// =====================================================================
//  LES BOSS, PLUS LISIBLES ET PLUS SPECTACULAIRES (v0.10.01)
//  Trois signes communs à tous les combats :
//   - ce qui va arriver est marqué sur le sol (ombre d'atterrissage, flèches de la charge ou du rasage) ;
//   - une flèche jaune qui bat montre quand et par où frapper (elle clignote quand l'occasion se termine) ;
//   - un coup porté = petit arrêt, éclat blanc et vraie grimace (b.pain).
//  Tout se dessine en quelques tracés simples, sans dégradé ni halo créés à chaque image. Les champs lus ici
//  (pain, shotT, throwT…) sont facultatifs : les dessins de boss servent aussi au tuto et aux crédits.
// =====================================================================
const PAIN_T = 26;
const bossPain = b => b.pain > 0 ? b.pain / PAIN_T : 0;                       // 1 au moment du coup → 0
const windUp = (t, n) => t > 0 && t <= n && !cine ? 1 - t / n : 0;            // 0 → 1 pendant les n dernières images avant l'attaque
// secousse de dessin, sans hasard (une pause ou un arrêt sur image ne la fait pas trembler) ; rien en « Animations réduites »
const shiver = (amp, s = 0) => REDUCED ? 0 : Math.sin(frame * 2.3 + s) * amp;

// une déformation à ressort, pour le dessin seulement : la valeur suit sa cible, la dépasse un peu et se pose (au lieu de sauter
// d'une pose à l'autre). Gardée sur l'objet dessiné (o._r), avancée une fois par pas de jeu ; k : raideur, d : ce qui reste d'élan
function souple(o, nom, cible, k = 0.3, d = 0.66){
  const R = o._r || (o._r = {}), r = R[nom];
  if(!r || REDUCED || !(Math.abs(r.x - cible) < 3)){ R[nom] = {x:cible, v:0}; return cible; }
  if(fxTick){ r.v = (r.v + (cible - r.x) * k) * d; r.x += r.v; }
  return r.x;
}
function secoue(o, nom, v){ const r = o._r && o._r[nom]; if(r && fxTick && !REDUCED) r.v += v; }

// appelé par bossDamage : le coup se sent
function bossImpact(b){
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  b.pain = PAIN_T;
  if(b.mode === 'magpie' && b.phase === 3) return;                            // phase 3 de la pie : inchangée
  if(!REDUCED) stompStop = Math.max(stompStop, b.mode === 'arena' || b.mode === 'ascent' ? 3 : 6);
  particles.push({x:cx, y:cy, vx:0, vy:0, life:9, max:9, color:'#ffffff', grav:0, size:24, type:'star', rot:0.3, vr:0.02, drag:1});
  ring(cx, cy, '#ffffff', 14, 62, 16);
  fxFlash(cx, cy, 58, '255,240,214'); fxSparks(cx, cy, 8, '#ffd98a', 4.2, 0, -0.3);
  const fx = DIE_FX[b.mode] || ['#c3418a', 'goo'], p2 = b.phase === 2;
  const col = b.mode === 'slime' && !p2 ? '#4fd66b' : b.mode === 'gecko' && p2 ? '#ef7a3c' : b.mode === 'swoop' ? (p2 ? '#b0335a' : '#4057b8') : fx[0];
  if(b.mode === 'swoop') feathers(cx, cy, 9, col);
  else if(b.mode === 'magpie') feathers(cx, cy, 9, '#1a1430');
  else burst(cx, cy, 12, col, 4.6, 34, 0.18, 3.4, fx[1]);
}
function feathers(x, y, n, color){
  for(let i = 0; i < n; i++) particles.push({x, y, vx:(Math.random() - 0.5) * 6, vy:-1 - Math.random() * 3, life:60 + Math.random() * 20, max:80,
    color:i % 3 ? color : '#ffffff', grav:0.035, size:5 + Math.random() * 2.5, type:'feather', rot:Math.random() * TAU, vr:(Math.random() - 0.5) * 0.16, drag:0.94});
}
// une grimace commune : les yeux fermés très fort (> <)
function painEyes(x1, x2, y, r, col, lw = 2){
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1 - r, y - r); ctx.lineTo(x1 + r * 0.7, y); ctx.lineTo(x1 - r, y + r);
  ctx.moveTo(x2 + r, y - r); ctx.lineTo(x2 - r * 0.7, y); ctx.lineTo(x2 + r, y + r);
  ctx.stroke();
}

// l'ombre d'atterrissage (celle du Yéti, pour tous) : k = 0 → 1 à mesure que l'impact approche
function landMark(x, y, k, rx, rgb){
  ctx.fillStyle = `rgba(12,8,30,${0.28 + 0.34 * k})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx * (0.45 + 0.5 * k), 2.5 + 3 * k, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},${0.6 + 0.4 * Math.sin(frame * 0.35)})`; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(x, y, rx, 6.5, 0, 0, TAU); ctx.stroke();
}
// des flèches qui filent sur le sol, de x0 vers le mur : « il va passer par ici »
function laneMark(x0, x1, y, k, rgb){
  const d = Math.sign(x1 - x0), n = Math.floor(Math.abs(x1 - x0) / 34), lit = REDUCED ? -1 : Math.floor(frame / 3) % 8;
  ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(let pass = 0; pass < 2; pass++){                                        // deux tracés seulement : les flèches pâles, puis les vives
    ctx.strokeStyle = `rgba(${rgb},${(pass ? 0.95 : 0.4) * (0.5 + 0.5 * k)})`;
    ctx.beginPath();
    for(let i = 0; i < n; i++) if((i % 8 === lit) === !!pass){ const x = x0 + d * (12 + i * 34); ctx.moveTo(x - d * 5, y - 6); ctx.lineTo(x + d * 3, y); ctx.lineTo(x - d * 5, y + 6); }
    ctx.stroke();
  }
}
// la flèche « frappe ici » : dx, dy = le sens de la flèche ; left = images qui restent (elle clignote à la fin)
function hitMark(x, y, dx, dy, left){
  if(left < 40 && frame % 8 < 3) return;
  const bob = REDUCED ? 0 : Math.abs(Math.sin(frame * 0.14)) * 6;
  ctx.save(); ctx.translate(x - dx * bob, y - dy * bob); ctx.rotate(Math.atan2(dy, dx));
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-11, -9); ctx.lineTo(-11, -4); ctx.lineTo(-20, -4); ctx.lineTo(-20, 4); ctx.lineTo(-11, 4); ctx.lineTo(-11, 9); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 4.5; ctx.strokeStyle = '#2a1640'; ctx.stroke();
  ctx.fillStyle = '#ffd54a'; ctx.fill();
  ctx.restore();
}

// sous le boss : où il va tomber, par où il va passer
function drawBossMarks(b){
  if(cine || b.dying) return;
  const cx = ix(b) + b.w / 2;
  if(b.mode === 'slime' && !b.onGround && (b.big || b.inBurst)){
    // le grand saut et les sauts spéciaux : l'endroit exact où il retombe
    const d = Math.max(0, FLOOR - b.h - b.y), t = 2 * (-b.vy + Math.sqrt(b.vy * b.vy + d));
    let lx = b.x + b.vx * t;
    if(lx < 0) lx = -lx; else if(lx + b.w > room.w) lx = 2 * (room.w - b.w) - lx;
    landMark(lx + b.w / 2, FLOOR, clamp(1 - t / 44, 0, 1), 38, b.phase === 2 ? '232,196,255' : '200,255,214');
  }
  if(b.mode === 'swoop'){
    if(b.state === 'warn' || b.state === 'dive') landMark(cx, FLOOR, b.state === 'dive' ? 1 : clamp(1 - b.stT / 45, 0, 0.8), 34, '255,90,80');
    else if(b.state === 'sweepWarn' || b.state === 'sweepDown'){ const d = b.x < W / 2 ? 1 : -1; laneMark(cx + d * 20, d > 0 ? W : 0, FLOOR - 9, b.state === 'sweepDown' ? 1 : clamp(1 - b.stT / 32, 0, 1), '255,70,70'); }
    else if(b.state === 'sweep' && b.turnT > 0){ const d = Math.sign(b.vx); laneMark(cx + d * 20, d > 0 ? W : 0, FLOOR - 9, 1, '255,70,70'); }
  }
  if(b.mode === 'yeti' && b.state === 'roar') laneMark(cx + b.face * 36, b.face > 0 ? W - 32 : 32, FLOOR - 9, clamp(1 - b.stT / 46, 0, 1), '214,40,60');
}
// par-dessus : par où le frapper
function drawBossWeak(b){
  if((cine && !bossDemo) || b.dying || b.inv > 0 || !(bossDemo || bossAide())) return;   // le tuto montre la même flèche ; en jeu : après une mort contre lui
  const x = ix(b), y = iy(b), cx = x + b.w / 2;
  if(b.mode === 'swoop' && b.state === 'stunned') hitMark(cx, y - 15, 0, 1, b.stT);
  else if(b.mode === 'gecko' && (b.state === 'stun' || b.state === 'stuck')){
    if(b.state === 'stun'){ if(b.stT <= 120) hitMark(cx, y - 14, 0, 1, b.stT); }   // d'abord « Saute-lui dessus ! », puis la flèche
    else hitMark(cx - b.side * 20, y + 6, b.side, 0.6, b.stT);
  }
  else if(b.mode === 'yeti' && b.state === 'dizzy'){
    // du côté libre (l'autre est contre le mur) ; tant que le bouclier tient, c'est lui qui bat
    const open = cx < W / 2 ? 1 : -1, sh = open > 0 ? b.shR : b.shL, ex = open > 0 ? x + b.w + 18 : x - 18;
    if(sh > 0){
      const p = 0.5 + 0.5 * Math.sin(frame * 0.25);
      ctx.strokeStyle = `rgba(255,213,74,${0.5 + 0.5 * p})`; ctx.lineWidth = 3; rr(open > 0 ? x + b.w - 1 : x - 15, y + 1, 16, b.h - 2, 6); ctx.stroke();
    } else hitMark(ex, y + b.h / 2, -open, 0, b.stT);
  }
  else if(b.mode === 'magpie' && b.state === 'stuck' && b.phase < 3){ const s = player.x + player.w / 2 < cx ? -1 : 1; hitMark(cx + s * 34, y + b.h / 2, -s, 0, b.stT); }
}

// changement de phase : il garde son ancienne allure pendant qu'il enrage (tremble, gonfle), puis se transforme d'un coup
const RAGE_AT = 120;
function rageScene(){ return cine && cine.kind === 'phase2' ? cine.t : 0; }
const raging = () => state === 'play' && rageScene() > 26;                                        // la pose de colère (poings levés, sourcils froncés…)
function rageDraw(b, t){
  if(REDUCED) return;
  const cx = ix(b) + b.w / 2, base = iy(b) + b.h, k = clamp(t / RAGE_AT, 0, 1), a = t - RAGE_AT;
  const s = a < 0 ? 1 + 0.12 * k * k : 1 + 0.34 * Math.exp(-a * 0.12) * Math.cos(a * 0.35);
  ctx.translate(cx + (a < 0 ? shiver(3.2 * k * k) : 0), base); ctx.scale(s, a < 0 ? 1 - 0.1 * k * k + shiver(0.03 * k, 1) : s); ctx.translate(-cx, -base);
}
// la colère se rassemble : des éclats convergent vers lui (la pie : les babioles volées, qui deviennent son armure)
function rageTick(b, t){
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  if(t > 34 && t < RAGE_AT - 14 && t % 3 === 0 && !REDUCED){
    const a = Math.random() * TAU, r = 70 + Math.random() * 50, n = 22, pie = b.mode === 'magpie';
    const cols = pie ? ['#ffd54a', '#7df9ff', '#ff6aa0', '#c8ff6a'] : b.mode === 'yeti' ? ['#ffffff', '#9fdcff'] : b.mode === 'slime' ? ['#4fd66b', '#a24be0'] : ['#ff6b6b', '#ffb03d'];
    particles.push({x:cx + Math.cos(a) * r, y:cy + Math.sin(a) * r, vx:-Math.cos(a) * r / n, vy:-Math.sin(a) * r / n, life:n, max:n, color:cols[Math.floor(Math.random() * cols.length)],
      grav:0, drag:1, size:pie ? 6 : 4, type:pie ? 'crumb' : 'dot', rot:a, vr:0.2});
  }
  if(t === RAGE_AT){
    ring(cx, cy, '#ffffff', 20, 170, 34);
    particles.push({x:cx, y:cy, vx:0, vy:0, life:16, max:16, color:'#ffffff', grav:0, size:48, type:'star', rot:0.3, vr:0.02, drag:1});
    if(b.mode === 'swoop') feathers(cx, cy, 16, '#b0335a');
    fxFlash(cx, cy, 90, '255,226,190', 9); fxSparks(cx, cy, 12, '#ffd98a', 5);
  }
}

// la mort : chacun la sienne (Roi Gluant : il fond, drawSlime ; le Gardien et le Gecko : sur le dos, les pattes en l'air ;
// le Yéti bascule comme un arbre ; la pie et le Seigneur Pourpre ont déjà leur scène)
const DIE_TURN = 34, YETI_TOPPLE = 46, YETI_DOWN = 70;
function dieDraw(b, k){
  const cx = ix(b) + b.w / 2, base = iy(b) + b.h, cy = base - b.h / 2;
  if(b.mode === 'swoop' || b.mode === 'gecko'){
    const t = clamp((k - DIE_TURN) / 20, 0, 1), r = REDUCED ? (t > 0 ? 1 : 0) : t < 1 ? easeInOutCubic(t) : 1;
    ctx.translate(cx + (k < DIE_TURN ? shiver(Math.min(3, k / 8)) : 0), cy - Math.sin(t * Math.PI) * 26 + (b.mode === 'gecko' ? 5 * r : 0));
    ctx.rotate(Math.PI * r); ctx.translate(-cx, -cy);
  } else if(b.mode === 'yeti'){
    const t = clamp((k - YETI_TOPPLE) / (YETI_DOWN - YETI_TOPPLE), 0, 1), bounce = k > YETI_DOWN && !REDUCED ? Math.abs(Math.sin((k - YETI_DOWN) * 0.4)) * 0.08 * Math.max(0, 1 - (k - YETI_DOWN) / 16) : 0;
    const sway = k < YETI_TOPPLE && !REDUCED ? Math.sin(k * 0.22) * 0.12 * Math.min(1, k / 20) : 0, dir = b.face || 1, px = cx - dir * 22;
    ctx.translate(px, base); ctx.rotate(-dir * (1.5 * t * t - bounce) + sway); ctx.translate(-px, -base);
  } else if(b.mode === 'slime'){
    ctx.translate(shiver(Math.min(2.5, k / 16)), 0);
  } else return false;
  return true;
}
function dieTick(b, k){
  if(b.mode === 'yeti' && k === YETI_DOWN){
    const x = b.x + b.w / 2 - (b.face || 1) * 34;
    addShake(11); SFX.thud(); SFX.crumble(); dust(x, FLOOR, 16); ring(x, FLOOR - 4, '#ffffff', 8, 80, 24);
    burst(x, FLOOR - 10, 16, '#bfe6ff', 4, 40, 0.16, 3.6, 'crumb'); fxBits(x - 26, FLOOR, 6, 1, -1.2, 1.7); fxBits(x + 26, FLOOR, 6, 1, 1.2, 1.7);
  }
  if((b.mode === 'swoop' || b.mode === 'gecko') && k === DIE_TURN + 20){ addShake(5); SFX.thud(); dust(b.x + b.w / 2, FLOOR, 8); }
  if(b.mode === 'swoop' && k % 12 === 0) feathers(b.x + b.w / 2, b.y + b.h / 2, 2, '#b0335a');
  if(b.mode === 'slime' && k > 40 && k % 7 === 0) burst(b.x + Math.random() * b.w, FLOOR - 6, 2, '#a24be0', 1.6, 26, 0.14, 3, 'goo');
}

// la couronne du Roi Gluant (sur sa tête, et toute seule quand il éclate)
function drawCrown(){
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(-15, -12); ctx.lineTo(-7, -6); ctx.lineTo(0, -15); ctx.lineTo(7, -6); ctx.lineTo(15, -12); ctx.lineTo(14, 0); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#6a4600'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.fillStyle = '#ffcc33'; ctx.fill();
  // facettes à l'ombre, liseré clair, bandeau martelé, boules au bout des pointes
  ctx.fillStyle = '#d9921c'; ctx.beginPath(); ctx.moveTo(-15, -12); ctx.lineTo(-7, -6); ctx.lineTo(-9, 0); ctx.lineTo(-14, 0); ctx.moveTo(0, -15); ctx.lineTo(7, -6); ctx.lineTo(4, -3.4); ctx.lineTo(0, -3.4); ctx.moveTo(15, -12); ctx.lineTo(14, 0); ctx.lineTo(10.6, 0); ctx.fill();
  ctx.fillStyle = '#b8720f'; ctx.fillRect(-14, -1.5, 28, 1.5); ctx.fillStyle = '#ffeea0'; ctx.fillRect(-12.4, -2.4, 24.8, 0.8);
  ctx.fillStyle = '#ffe58a'; ctx.strokeStyle = '#6a4600'; ctx.lineWidth = 0.9; ctx.beginPath(); for(const [x, y] of [[-15, -12.4], [0, -15.4], [15, -12.4]]){ ctx.moveTo(x + 1.9, y); ctx.arc(x, y, 1.9, 0, TAU); } ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(0, -5.6, 2.2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7a1230'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.fillStyle = '#ffd0da'; ctx.beginPath(); ctx.arc(-0.7, -6.3, 0.7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2ee6ff'; ctx.beginPath(); ctx.arc(-8, -3, 1.4, 0, TAU); ctx.arc(8, -3, 1.4, 0, TAU); ctx.fill();
}
// à quelle hauteur elle flotte au-dessus de lui : elle arrive en retard à chaque chute (et à son entrée, bien après lui)
const CROWN_IN = 132;
// la présentation du boss est en cours (mais pas pour le faux boss du tuto, affiché par-dessus)
const bossEntrance = () => state === 'play' && !bossDemo && !!cine && cine.kind === 'intro';
function crownLift(b){
  if(bossEntrance() && b === boss){ const left = Math.min(CROWN_IN, cine.dur) - cine.t; if(left > 0) return REDUCED ? 0 : b.onGround ? left * left * 0.1 : 400; }
  if(REDUCED) return 0;
  return (b.onGround ? Math.max(0, b.squash) * 22 : clamp((b.vy || 0) * 0.95, 0, 12)) + Math.sin(Math.min(1, bossPain(b)) * Math.PI) * 13;
}
