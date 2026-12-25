// =====================================================================
//  DRAW: BOSSES
// =====================================================================
// le Seigneur Pourpre respire comme un cœur, se contracte avant de tirer, recule d'un bond quand le coup part
function drawEyeBoss(b){
  if(REDUCED){ oeilPourpre(b); return; }
  const cx = ix(b) + b.w / 2, cy = iy(b) + b.h / 2, u = frame % 64, coeur = u < 10 ? Math.sin(u / 10 * Math.PI) : u > 13 && u < 23 ? 0.6 * Math.sin((u - 13) / 10 * Math.PI) : 0;
  const tir = b.shotT > 0 ? b.shotT / 10 : 0, prep = b.special || b.cross || b.fleeing || b.dying ? 0 : windUp(b.fireT, 24), a = Math.atan2(player.y + player.h / 2 - cy, player.x + player.w / 2 - cx);
  const s = souple(b, 'oeil', 1 + 0.025 * coeur - 0.06 * prep + 0.1 * tir - 0.12 * bossPain(b), 0.36, 0.7);
  ctx.save(); ctx.translate(cx - Math.cos(a) * tir * 4, cy - Math.sin(a) * tir * 4); ctx.scale(s, s); ctx.translate(-cx, -cy); oeilPourpre(b); ctx.restore();
}
function oeilPourpre(b){
  const x = ix(b), y = iy(b), cx = x + b.w / 2, cy = y + b.h / 2;
  const angry = b.hp <= b.enrage, hit = b.hitT > 0, pain = bossPain(b);
  // v0.10.01 : on lit ce qu'il prépare : avant un tir, les épines se rétractent, l'œil s'ouvre grand et une boule grossit dans la
  // pupille ; chaque attaque spéciale a sa pose (pluie : tout pointe vers le haut ; anneau : un cercle se referme ; spirale : il tourne)
  const sp = b.special, st = sp ? Math.min(1, sp.t / 50) : 0, kind = sp ? sp.kind : '';
  const load = sp ? (sp.t < 50 ? st : 0) : b.cross || b.fleeing || b.dying ? 0 : windUp(b.fireT, 24);
  const kick = b.shotT > 0 ? b.shotT / 10 : 0, arms = b.dying > ASCENT_LAVA ? Math.min(1, (b.dying - ASCENT_LAVA) / 10) : 0;
  const up = Math.max(arms, kind === 'pluie' ? st : 0);
  softGlow(cx, cy, 52 + load * 14, 52 + load * 14, '255,60,120', (angry ? 0.45 + 0.15 * Math.sin(frame * 0.3) : 0.25) + load * 0.3);
  if(kind === 'anneau' && sp.t < 50){
    ctx.strokeStyle = `rgba(255,170,90,${0.3 + 0.7 * st})`; ctx.lineWidth = 1.5 + 2 * st;
    ctx.beginPath(); ctx.arc(cx, cy, 74 - 40 * st, 0, TAU); ctx.stroke();
  }
  const turn = frame * (angry ? 0.05 : 0.025) + (kind === 'spirale' ? (sp.t < 50 ? sp.t * sp.t * 0.004 : 10 + (sp.t - 50) * 0.3) : 0);
  ctx.beginPath();
  for(let i = 0; i < 10; i++){
    const a = i * TAU / 10 + turn, sn = Math.sin(a);
    const len = 30 + Math.sin(frame * 0.1 + i) * 2 - load * 8 + kick * 9 - pain * 7 + up * Math.max(0, -sn) * 16;
    const sw = kind === 'spirale' ? -0.35 * st : 0;
    ctx.moveTo(cx + Math.cos(a + sw) * len, cy + Math.sin(a + sw) * len);
    ctx.lineTo(cx + Math.cos(a + 0.22) * 18, cy + Math.sin(a + 0.22) * 18);
    ctx.lineTo(cx + Math.cos(a - 0.22) * 18, cy + Math.sin(a - 0.22) * 18);
    ctx.closePath();
  }
  ctx.fillStyle = hit ? '#ffffff' : '#5c1440'; ctx.fill();
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a0510'; ctx.lineWidth = 1.6; ctx.stroke();
  if(!hit){   // chaque épine : une face claire et une pointe d'os
    const pointe = (i, u, v) => { const a = i * TAU / 10 + turn, sn = Math.sin(a), len = 30 + Math.sin(frame * 0.1 + i) * 2 - load * 8 + kick * 9 - pain * 7 + up * Math.max(0, -sn) * 16, sw = kind === 'spirale' ? -0.35 * st : 0;
      const X = cx + Math.cos(a + sw) * len, Y = cy + Math.sin(a + sw) * len, bx = cx + Math.cos(a + u) * 18, by = cy + Math.sin(a + u) * 18, cx2 = cx + Math.cos(a) * 18, cy2 = cy + Math.sin(a) * 18; ctx.moveTo(X, Y); ctx.lineTo(X + (bx - X) * v, Y + (by - Y) * v); ctx.lineTo(X + (cx2 - X) * v, Y + (cy2 - Y) * v); };
    ctx.fillStyle = angry ? '#b0305a' : '#8f2f78'; ctx.beginPath(); for(let i = 0; i < 10; i++) pointe(i, -0.2, 1); ctx.fill();
    ctx.fillStyle = '#f3cfae'; ctx.beginPath(); for(let i = 0; i < 10; i++){ pointe(i, -0.2, 0.3); pointe(i, 0.2, 0.3); } ctx.fill();
  }
  // v0.10.01 : globe et paupières éclairés par la lave, gardés en image (08b)
  objSpr('oeil' + (hit ? 'h' : angry ? 'a' : ''), cx, cy, [-23, -23, 46, 46], () => {
    const g = ctx.createRadialGradient(-6, -6, 4, 0, 0, 22);
    g.addColorStop(0, hit ? '#ffffff' : '#c3418a'); g.addColorStop(1, hit ? '#ffd6e6' : (angry ? '#7a0f2e' : '#5b1660'));
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.fillStyle = g; ctx.fill();
    if(!hit){   // la chair : plis autour de l'orbite, verrues, écailles sombres
      ctx.strokeStyle = angry ? 'rgba(50,4,20,0.6)' : 'rgba(40,6,50,0.6)'; ctx.lineCap = 'round'; ctx.lineWidth = 1.3; ctx.beginPath();
      for(const [r, a, l] of [[16.2, -2.6, 0.9], [18.2, -1.2, 0.7], [16.4, 0.35, 0.8], [18, 1.5, 0.8], [16.6, 2.5, 0.6], [18.6, -2.9, 0.35]]){ ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.arc(0, 0, r, a, a + l); } ctx.stroke();
      for(let i = 0; i < 11; i++){ const a = i * 0.57 + hash(i) * 0.4, r = 15.6 + hash(i + 40) * 3.6, q = 0.6 + hash(i + 9) * 0.7; ctx.fillStyle = i % 3 ? (angry ? '#c2355a' : '#a84a9c') : (angry ? '#4c0a1e' : '#3a0f42'); ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, q, 0, TAU); ctx.fill(); }
      formShade(0, 0, 20.4, 20.4, 0.85);
    }
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.strokeStyle = '#1a0510'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, TAU); ctx.fillStyle = '#fff3ea'; ctx.fill();
    if(!hit){ const o = ctx.createRadialGradient(0, 3, 5, 0, 0, 14); o.addColorStop(0, 'rgba(90,20,60,0)'); o.addColorStop(1, 'rgba(90,20,60,0.42)'); ctx.fillStyle = o; ctx.fill(); }
  });
  ctx.strokeStyle = 'rgba(220,40,60,0.55)'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  for(let i = 0; i < 6; i++){ const a = i * 1.05 + 0.3; ctx.moveTo(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13); ctx.quadraticCurveTo(cx + Math.cos(a + 0.2) * 9, cy + Math.sin(a + 0.2) * 9, cx + Math.cos(a - 0.1) * 7, cy + Math.sin(a - 0.1) * 7); }
  ctx.stroke();
  // le regard : sur XELIAX, sauf la pluie de feu (il regarde en l'air) et la spirale (la pupille tourne)
  const a = up > 0.3 ? -Math.PI / 2 : kind === 'spirale' ? turn * 0.6 : Math.atan2(player.y + player.h / 2 - cy, player.x + player.w / 2 - cx);
  const px = cx + Math.cos(a) * 5, py = cy + Math.sin(a) * 5;
  ctx.fillStyle = angry ? '#ff1f3d' : '#ff3d6e'; ctx.beginPath(); ctx.arc(px, py, 7 + load * 1.5, 0, TAU); ctx.fill();
  // l'iris : cerne sombre, fibres claires, qui se resserrent quand il charge
  ctx.strokeStyle = angry ? '#7a0418' : '#8c0f3c'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.strokeStyle = angry ? '#ffb03d' : '#ffa0b8'; ctx.lineWidth = 0.8; ctx.beginPath(); for(let i = 0; i < 9; i++){ const q = i * TAU / 9 + 0.2, r0 = 3.4 + (i & 1) * 0.7, r1 = 5.8 + load; ctx.moveTo(px + Math.cos(q) * r0, py + Math.sin(q) * r0); ctx.lineTo(px + Math.cos(q) * r1, py + Math.sin(q) * r1); } ctx.stroke();
  ctx.fillStyle = '#14030a'; ctx.beginPath(); ctx.ellipse(px, py, angry ? 1.6 : 3.4 * (1 - load * 0.6), 4.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px - 2.4, py - 2.6, 1.6, 0, TAU); ctx.fill();
  // à son entrée, il se matérialise paupière close, puis ouvre l'œil d'un coup
  const wake = bossEntrance() && b.mode === 'arena' ? clamp((cine.t - 142) / 8, 0, 1) : 1;
  let lid = angry ? 0.42 : 0.15 + (frame % 240 < 8 && !load ? 0.8 : 0);
  lid = wake < 1 ? 1 - wake * 0.95 : lid * (1 - load * 0.9);
  if(pain > 0) lid = Math.max(lid, 0.5 * Math.min(1, pain * 2));
  if(lid > 0.05){
    // v0.10.01 (Firefox) : la part du disque au-dessus (ou au-dessous) d'une hauteur, tracée telle quelle : pas de découpe
    const R = 13.6, part = (Y, bas) => { const t = Math.asin(clamp((Y - cy) / R, -1, 1)); ctx.beginPath(); if(bas) ctx.arc(cx, cy, R, t, Math.PI - t); else ctx.arc(cx, cy, R, Math.PI - t, TAU + t); ctx.closePath(); ctx.fill(); };
    const corde = (Y, d0, d1) => { const l = Math.sqrt(Math.max(0, R * R - (Y - cy) * (Y - cy))), q = l / 15, m = Y + (d0 + d1) / 2; ctx.beginPath(); ctx.moveTo(cx - l, m + (d0 - d1) / 2 * q); ctx.lineTo(cx + l, m - (d0 - d1) / 2 * q); ctx.stroke(); };
    ctx.fillStyle = hit ? '#ffd6e6' : angry ? '#7a0f2e' : '#5b1660';
    part(cy - 15 + 30 * lid);
    ctx.strokeStyle = '#1a0510'; ctx.lineWidth = 1.6;
    if(pain > 0){ const low = 30 * 0.46 * Math.min(1, pain * 2); part(cy + 15 - low, true); corde(cy + 15 - low, -1, 1); }
    corde(cy - 15 + 30 * lid, 0, angry ? -3 : 0);
  }
  ctx.beginPath(); ctx.arc(cx, cy, 13.5, 0, TAU); ctx.strokeStyle = '#1a0510'; ctx.lineWidth = 1.4; ctx.stroke();
  // la boule de feu qui grossit dans la pupille
  if(load > 0.05){
    const r = 1.5 + load * 5.5 + shiver(0.6 * load);
    ctx.fillStyle = 'rgba(255,61,122,0.55)'; ctx.beginPath(); ctx.arc(px, py, r + 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff0f5'; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
  }
  // shield bubble while the last hit is still protecting it (shots bounce off)
  if(b.inv > 0 || b.shieldT > 0){
    const k = Math.max(b.inv / 60, (b.shieldT || 0) / 12);
    ctx.beginPath(); ctx.arc(cx, cy, 36 + Math.sin(frame * 0.4) * 1.5, 0, TAU);
    ctx.fillStyle = `rgba(200,220,255,${0.06 + 0.12 * k})`; ctx.fill();
    ctx.strokeStyle = `rgba(210,226,255,${0.25 + 0.55 * k})`; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawSlime(b){
  const x = ix(b), y = iy(b);
  const p2 = b.phase === 2;
  const col = p2 ? '#a24be0' : '#4fd66b', dark = p2 ? '#3e0f66' : '#1e6b32', light = p2 ? '#d7a6ff' : '#b8f5c4';
  const flash = b.hitT > 0 || (b.inv > 0 && Math.floor(b.inv / 4) % 2 === 0);
  // v0.10.01 : il se tasse avant chaque saut (bien plus, et plus longtemps, avant un grand), s'étire avec la vitesse, fond quand il meurt
  const pain = bossPain(b), melt = b.dying ? easeInCubic(clamp((b.dying - 34) / 60, 0, 1)) : 0;
  const bigNext = !(b.burst > 0) && (p2 ? b.hops % 2 === 0 : b.hops % 3 === 2);
  const pre = b.onGround && !(b.warnT > 0) && !b.dying ? windUp(b.hopT, b.burst > 0 ? 9 : bigNext ? 24 : 13) : 0;
  let sq = b.squash + Math.sin(frame * 0.12) * 0.03 + easeOutCubic(pre) * (bigNext ? 0.34 : 0.2) + (pre > 0.5 && bigNext ? shiver(0.025) : 0);
  if(!b.onGround) sq -= Math.min(0.2, Math.abs(b.vy || 0) * 0.016);
  sq = clamp(sq + pain * pain * 0.42, -0.4, 0.5);
  if(!b.dying) sq = clamp(souple(b, 'gelee', sq, 0.42, 0.72), -0.45, 0.58);   // la gelée tremblote après chaque choc
  sq += melt * 0.5;
  if(melt > 0) sq = Math.min(sq, 0.8);
  const w = b.w * (1 + sq), h = b.h * (1 - sq);
  const cx = x + b.w / 2, base = y + b.h;
  if(!b.noShadow && (b.onGround || !(b.big || b.inBurst))){   // crédits : pas d'ombre au sol ; grand saut : l'ombre est là où il va retomber (09b)
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    const sh = clamp(1 - (FLOOR - base) / 140, 0.3, 1);
    ctx.beginPath(); ctx.ellipse(cx, FLOOR, 30 * sh, 4 * sh, 0, 0, TAU); ctx.fill();
  }
  // la gelée a de l'inertie : le sommet traîne derrière sa course, et ballotte un peu au repos
  const mou = REDUCED ? 0 : clamp(-(b.vx || 0) * 1.5, -7, 7) * (b.onGround ? 0.4 : 1) + Math.sin(frame * 0.09) * 1.1, tx = cx + mou, g1 = Math.sin(frame * 0.13) * 1.2, pied = b.onGround ? 3.5 : -1;
  const body = () => {   // une masse lourde, évasée en bas, avec des bourrelets inégaux
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 - pied, base - 1);
    ctx.bezierCurveTo(cx - w / 2 + 1, base - h * 0.2, cx - w / 2 - 5 + mou * 0.3, base - h * 0.42, cx - w * 0.44 + mou * 0.6, base - h * 0.62);
    ctx.bezierCurveTo(cx - w * 0.36 + mou * 0.8, base - h * 0.92, tx - w * 0.2, base - h, tx, base - h);
    ctx.bezierCurveTo(tx + w * 0.22, base - h, cx + w * 0.38 + mou * 0.8, base - h * 0.9, cx + w * 0.45 + mou * 0.6, base - h * 0.58);
    ctx.bezierCurveTo(cx + w / 2 + 5 + mou * 0.3, base - h * 0.38, cx + w / 2 - 1, base - h * 0.18, cx + w / 2 + pied, base - 1);
    ctx.quadraticCurveTo(cx + w / 2 - 3, base + 3 + g1, cx + w * 0.3, base + 1);
    ctx.quadraticCurveTo(cx + w * 0.17, base + 4.5, cx + w * 0.02, base + 0.6);
    ctx.quadraticCurveTo(cx - w * 0.1, base + 3 - g1, cx - w * 0.22, base + 1);
    ctx.quadraticCurveTo(cx - w * 0.36, base + 4, cx - w / 2 - pied, base - 1);
    ctx.closePath();
  };
  // v0.10.01 (perf) : dégradé gardé, étiré à la hauteur du boss
  enForme(cx, base - h / 2, Math.hypot(w * 0.55 + 9, h / 2 + 6), () => { body();
  ctx.save(); ctx.translate(0, base - h); ctx.scale(1, h);
  ctx.fillStyle = gradGarde('gluant' + (flash ? 'f' : col), () => { const g = ctx.createLinearGradient(0, 0, 0, 1); g.addColorStop(0, flash ? '#ffffff' : light); g.addColorStop(0.45, flash ? '#ffffff' : col); g.addColorStop(1, flash ? '#ffe0f0' : shade(col, -0.25)); return g; });
  ctx.fill(); ctx.restore(); }, () => {
  if(!flash){   // gelée : ombre douce, cœur plus clair (la lumière la traverse), liseré du bon côté
    formShade(cx, base - h * 0.46, w * 0.72, h * 0.7, 0.8, true);
    softGlow(cx, base - h * 0.2, w * 0.36, h * 0.26, light, 0.4);
    // ce qu'il a avalé flotte dedans : une pièce, un os, un bout de ficelle
    const fl = i => Math.sin(frame * 0.025 + i * 2.1), al = ctx.globalAlpha; ctx.globalAlpha = al * 0.5; ctx.lineCap = 'round';
    ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx + w * 0.33, base - h * (0.3 + fl(0) * 0.05), 3.6, 4.2, 0.4 + fl(0) * 0.3, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(cx - w * 0.33, base - h * (0.26 + fl(1) * 0.05)); ctx.rotate(0.7 + fl(1) * 0.25);
    ctx.strokeStyle = '#fff8e6'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.stroke(); ctx.fillStyle = '#fff8e6'; for(const e of [-1, 1]){ ctx.beginPath(); ctx.arc(e * 4.8, -1.5, 1.9, 0, TAU); ctx.arc(e * 4.8, 1.5, 1.9, 0, TAU); ctx.fill(); } ctx.restore();
    ctx.save(); ctx.translate(cx + w * 0.17 + mou * 0.5, base - h * (0.83 + fl(2) * 0.02)); ctx.rotate(-0.35 + fl(2) * 0.2); ctx.strokeStyle = '#b5722c'; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(-4.5, 0); ctx.lineTo(4.5, 0); ctx.stroke(); ctx.strokeStyle = '#f3cf8d'; ctx.lineWidth = 1; ctx.beginPath(); for(const e of [-3, 0.5, 4]){ ctx.moveTo(e - 1, 1.4); ctx.lineTo(e + 1, -1.4); } ctx.stroke(); ctx.restore();
    ctx.globalAlpha = al;
    // l'épaisseur de la gelée : un bord plus sombre en bas, une coulée claire sur le flanc
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(cx - w * 0.43, base - h * 0.16); ctx.quadraticCurveTo(cx - w * 0.47 + mou * 0.3, base - h * 0.4, cx - w * 0.36 + mou * 0.6, base - h * 0.66); ctx.stroke();
  }
  for(let i = 0; i < 4; i++){
    const bx = cx + Math.sin(frame * 0.02 + i * 1.7) * w * 0.3, byy = base - h * (0.25 + 0.15 * i) + Math.sin(frame * 0.03 + i) * 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(bx, byy, 1.5 + i * 0.6, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.beginPath(); ctx.ellipse(cx - w * 0.22 + mou * 0.7, base - h * 0.8, 6, 2.8, -0.55, 0, TAU); ctx.ellipse(cx - w * 0.33 + mou * 0.6, base - h * 0.66, 1.7, 1.4, 0, 0, TAU); ctx.fill();
  });
  body(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  const lift = crownLift(b);   // v0.10.01 : la couronne suit avec un temps de retard (elle flotte à la chute, saute au choc)
  ctx.translate(tx, base - h + 2 - lift); ctx.rotate(mou * 0.018 + clamp(sq, -0.3, 0.4) * 0.6 * (1 - melt) + Math.sin(frame * 0.1) * 0.05 + (lift > 1 ? Math.sin(lift * 0.5) * 0.12 : 0));
  drawCrown();
  ctx.restore();
  const ey = base - h * 0.52, lk = clamp((player.x - cx) * 0.03, -2.2, 2.2);
  // le regard annonce : en l'air avant un grand saut, vers le bas quand il retombe
  const ly = pre > 0 ? (bigNext ? -2.6 : -1) * pre : !b.onGround && b.vy > 2 ? 3 : 1, ko = pain > 0 || b.dying > 0, mad = p2 || b.hp <= b.enrage || raging();
  const fx = mou * 0.5, cil = !mad && pre === 0 && frame % 210 < 7;
  if(ko) painEyes(cx - 9, cx + 9, ey, 5, dark, 2.4);
  else for(const s of [-1, 1]){
    const ex = cx + s * 9 + fx;
    if(cil){ ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - 4.5, ey); ctx.quadraticCurveTo(ex, ey + 3, ex + 4.5, ey); ctx.stroke(); continue; }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, ey, 5.2, 6.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#14082a'; ctx.beginPath(); ctx.arc(ex + lk, ey + ly, 2.8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + lk - 0.9, ey + ly - 1.1, 0.95, 0, TAU); ctx.fill();
    { const t = mad ? -s * 0.3 : 0, a = Math.PI * (mad ? 0.2 : 0.27); ctx.fillStyle = shade(col, -0.12); ctx.beginPath(); ctx.ellipse(ex, ey, 5.2, 6.2, 0, Math.PI + a - t, TAU - a - t); ctx.closePath(); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.stroke(); }   // la paupière, lourde
    if(mad){   // v0.10.01 : sourcils froncés vers le nez (avant, l'inverse : il avait l'air triste)
      ctx.strokeStyle = dark; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex + s * 6, ey - 9); ctx.lineTo(ex - s * 4, ey - 5); ctx.stroke();
    }
  }
  ctx.strokeStyle = dark; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  if(ko){   // la bouche tordue
    ctx.fillStyle = '#2a0a1a'; ctx.beginPath(); ctx.ellipse(cx, base - h * 0.24, 8, Math.min(6, h * 0.14), 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else if(pre > 0.2 || (raging() && !p2)){   // les dents serrées : il pousse
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 8, base - h * 0.24); for(let i = 1; i <= 4; i++) ctx.lineTo(cx - 8 + i * 4, base - h * 0.24 + (i % 2 ? 2.5 : 0)); ctx.stroke();
  } else if(!b.onGround){
    ctx.fillStyle = '#2a0a1a'; ctx.beginPath(); ctx.ellipse(cx + fx, base - h * 0.22, 5.4, b.vy > 4 ? 7 : 4, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff6b8a'; ctx.beginPath(); ctx.ellipse(cx + fx, base - h * 0.22 + (b.vy > 4 ? 4 : 2), 3, b.vy > 4 ? 2.2 : 1.3, 0, 0, TAU); ctx.fill();
  } else if(p2){
    ctx.fillStyle = '#2a0a1a'; ctx.beginPath(); ctx.moveTo(cx - 9, base - h * 0.27); ctx.quadraticCurveTo(cx, base - h * 0.08, cx + 9, base - h * 0.27); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for(const tx of [-5, 0, 5]){ ctx.beginPath(); ctx.moveTo(cx + tx - 1.8, base - h * 0.26); ctx.lineTo(cx + tx, base - h * 0.2); ctx.lineTo(cx + tx + 1.8, base - h * 0.26); ctx.fill(); }
  } else {
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 11 + fx, base - h * 0.31); ctx.quadraticCurveTo(cx + fx, base - h * 0.14, cx + 11 + fx, base - h * 0.32); ctx.moveTo(cx - 12.6 + fx, base - h * 0.29); ctx.lineTo(cx - 9.6 + fx, base - h * 0.34); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(cx + 3.4 + fx, base - h * 0.235); ctx.lineTo(cx + 5.4 + fx, base - h * 0.235 - 4); ctx.lineTo(cx + 7 + fx, base - h * 0.27); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // l'attaque spéciale : autant de « ! » que de sauts qui arrivent
  const left = b.warnT > 0 ? 3 : b.inBurst ? b.burst + 1 : 0;
  if(left && !b.dying) outlined('!'.repeat(left), cx, base - h - 20 - lift, 20, '#ff3d3d', '#ffffff', 4, FD, 400, 'center');
}

function drawSwoop(b){
  const x = ix(b), y = iy(b);
  const p2 = b.phase === 2, fury = raging();
  const body = p2 ? '#b0335a' : '#4057b8', dark = p2 ? '#4a0f24' : '#18245a', belly = p2 ? '#ffc2d2' : '#cdd9ff';
  const cx = x + b.w / 2, cy = y + b.h / 2;
  const warn = b.state === 'warn' || b.state === 'sweepWarn', stunned = b.state === 'stunned', dive = b.state === 'dive' || b.state === 'sweep' || b.state === 'sweepDown';
  if(b.state === 'sweep'){
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for(let i = 0; i < 4; i++){ const ly = cy - 12 + i * 8, lx = cx - Math.sign(b.vx) * (30 + (frame * 3 + i * 11) % 22); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - Math.sign(b.vx) * 16, ly); ctx.stroke(); }
  }
  const hit = b.hitT > 0, pain = bossPain(b), ko = pain > 0 || b.dying > 0, sweeping = b.state === 'sweepWarn' || b.state === 'sweep' || b.state === 'sweepDown' || b.state === 'sweepGo';
  // v0.10.01 : une pose par attaque. Plongeon : ailes levées, il se ramasse, puis file le bec en avant. Rasage : penché en
  // arrière, les serres dehors, puis couché dans le sens de la course. Bombes : il les tient dans ses serres avant de les lâcher.
  const wk = warn ? clamp(1 - b.stT / (b.state === 'warn' ? 40 : 28), 0, 1) : 0, dirS = b.state === 'sweep' ? Math.sign(b.vx) || 1 : b.x < W / 2 ? 1 : -1;
  if(warn){
    softGlow(cx, cy, 46, 46, '255,60,60', 0.42 + 0.2 * Math.sin(frame * 0.6));
    outlined('!', cx, y - 14, 20, '#ff3d3d', '#ffffff', 4, FD, 400, 'center');
  }
  if(b.cineGlow) softGlow(cx, cy, 66, 66, '255,214,120', 0.38 + 0.15 * Math.sin(frame * 0.5));
  if(!stunned && !dive && !warn && !b.noShadow){
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(cx, FLOOR, 18, 3, 0, 0, TAU); ctx.fill();
  }
  const drop = b.state === 'hover' && !b.cineGlow && !b.dying ? windUp(b.fireT, 20) : 0;
  let sx = 1, sy = 1, lean = 0;
  if(b.state === 'warn'){ sx = 1 + 0.14 * wk; sy = 1 - 0.16 * wk; }
  else if(b.state === 'dive'){ sx = 0.84; sy = 1.2; }
  else if(stunned){ sx = 1.12 + Math.sin(frame * 0.12) * 0.02; sy = 0.86; }
  else if(b.state === 'sweepWarn') lean = -0.38 * wk * dirS;
  else if(b.state === 'sweep'){ lean = b.turnT > 0 ? -0.3 * dirS : 0.42 * dirS; sy = 0.92; }
  if(pain > 0){ sx += 0.24 * pain * pain; sy -= 0.24 * pain * pain; lean += Math.sin(frame * 0.9) * 0.16 * pain; }
  sx = souple(b, 'sx', sx, 0.4, 0.66); sy = souple(b, 'sy', sy, 0.4, 0.66); lean = souple(b, 'lean', lean, 0.34, 0.66);   // il passe d'une pose à l'autre avec de l'élan
  ctx.save();
  ctx.translate(cx + (warn ? shiver(1.6 * wk) : 0), cy + (stunned ? 20 : 0)); ctx.rotate(lean); ctx.scale(sx, sy); ctx.translate(-cx, -cy - (stunned ? 20 : 0));
  ctx.lineJoin = 'round';
  // la queue : trois plumes en éventail, qui battent à contretemps des ailes
  ctx.fillStyle = hit ? '#ffffff' : shade(body, -0.32); ctx.strokeStyle = dark; ctx.lineWidth = 1.4;
  for(const s of [-1, 1, 0]){ ctx.save(); ctx.translate(cx, cy + 13); ctx.rotate(-s * (0.36 + (ko || stunned ? 0.4 : Math.sin(frame * 0.28 - 0.9) * 0.7) * 0.12)); ctx.beginPath(); ctx.moveTo(-3.6, 0); ctx.quadraticCurveTo(-4.4, 9, 0, 13); ctx.quadraticCurveTo(4.4, 9, 3.6, 0); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if(drop > 0 || b.throwT > 0){   // les bombes tenues dans les serres (autant qu'il va en lâcher)
    const n = p2 ? 3 : b.hp <= b.enrage ? 2 : 1;
    ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); for(const s of [-1, 1]){ ctx.moveTo(cx + s * 7, cy + 17); ctx.lineTo(cx + s * (drop > 0 ? 5 : 11), cy + 23); } ctx.stroke();
    if(drop > 0) for(let i = 0; i < n; i++){
      const bx = cx + (i - (n - 1) / 2) * 8, by = cy + 18 + 8 * easeOutCubic(drop);
      ctx.fillStyle = drop > 0.6 && frame % 6 < 3 ? '#ff3d3d' : '#1a1430'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#000000'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = frame % 4 < 2 ? '#ffd54a' : '#ff6a2a'; star(bx + 5, by - 7, 2.6, frame * 0.4);
    }
  }
  const flap = ko && !stunned ? -0.5 + Math.sin(frame * 0.9) * 0.5 : stunned ? 0.6 + Math.sin(frame * 0.12) * 0.06 : b.state === 'dive' ? -1.25 : b.state === 'warn' ? lerp(0.3, -1.15, easeOutCubic(wk)) + shiver(0.06) : b.state === 'sweep' ? -0.5 : dive ? -1.0
    : b.state === 'sweepWarn' ? -0.35 + Math.sin(frame * 0.6) * 0.15 : Math.sin(frame * (b.state === 'rise' ? 0.5 : 0.28)) * 0.7;
  ctx.lineJoin = 'round';
  const plumeC = shade(body, -0.32), couvC = shade(body, -0.08);
  for(const s of [-1, 1]){
    ctx.save(); ctx.translate(cx + s * 12, cy - 2); ctx.rotate(s * flap);
    // les rémiges : chaque plume est arrondie, la main de l'aile traîne un peu derrière le bras
    ctx.rotate(REDUCED ? 0 : s * Math.cos(frame * 0.28) * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(s * 20, -18, s * 34, -6.5);
    ctx.quadraticCurveTo(s * 35, -2.6, s * 30.4, -1.4); ctx.quadraticCurveTo(s * 34.6, 2.6, s * 27.6, 4.2); ctx.quadraticCurveTo(s * 30, 8.8, s * 22.6, 8.4); ctx.quadraticCurveTo(s * 22, 12, s * 15.4, 9.6);
    ctx.quadraticCurveTo(s * 8, 11, 0, 6);
    ctx.closePath();
    ctx.fillStyle = hit ? '#ffffff' : plumeC; ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 1.6; ctx.stroke();
    if(!hit){ ctx.fillStyle = couvC; ctx.beginPath(); ctx.moveTo(1, -5.4); ctx.quadraticCurveTo(s * 18, -15.6, s * 29, -7.6); ctx.quadraticCurveTo(s * 26, -2.8, s * 21.6, -3.6); ctx.quadraticCurveTo(s * 19.4, 0.8, s * 14.6, -0.6); ctx.quadraticCurveTo(s * 11.4, 3.8, s * 6.4, 2.2); ctx.lineTo(1, 3); ctx.fill(); }   // les couvertures, plus claires
    if(!hit){   // v0.10.01 : les grandes plumes
      ctx.strokeStyle = shade(body, 0.22); ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(s * 6, -6); ctx.quadraticCurveTo(s * 20, -13, s * 31, -5.5); ctx.moveTo(s * 8, -1); ctx.quadraticCurveTo(s * 18, -5, s * 28, 1.5); ctx.moveTo(s * 9, 4); ctx.quadraticCurveTo(s * 15, 1, s * 23, 6); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = hit ? '#ffffff' : body;
  ctx.beginPath();
  // les aigrettes : couchées en arrière quand il fonce, dressées quand il vise
  const aig = dive ? 4 : warn ? -1.5 : ko || stunned ? 3 : Math.sin(frame * 0.05) * 0.5;
  for(const s of [-1, 1]){ ctx.moveTo(cx + s * 15.5, cy - 12); ctx.quadraticCurveTo(cx + s * 17.5, cy - 19 + aig, cx + s * (16.5 + aig * 0.6), cy - 26.5 + aig); ctx.quadraticCurveTo(cx + s * 9, cy - 23.5 + aig * 0.5, cx + s * 3, cy - 18); }
  ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.7; ctx.stroke();
  objSpr('hibou' + (hit ? 'h' : p2 ? '2' : ''), cx, cy, [-25, -23, 50, 46], () => {   // le corps, gardé en image : plumage, plastron, masque
    ctx.save(); poilu(22, 20, 25, 0.06, 9); ctx.fillStyle = hit ? '#ffffff' : body; ctx.fill(); ctx.clip();
    if(!hit){
      ctx.fillStyle = shade(body, -0.2); ctx.beginPath(); ctx.moveTo(-24, -8); for(let i = 0; i < 4; i++){ ctx.lineTo(-20.5 + i * 1.3, -6 + i * 5.6); ctx.lineTo(-16.6 + i * 1.6, -4 + i * 5.6); } ctx.lineTo(-8, 22); ctx.lineTo(-24, 22); ctx.fill();
      ctx.beginPath(); ctx.moveTo(24, -8); for(let i = 0; i < 4; i++){ ctx.lineTo(20.5 - i * 1.3, -6 + i * 5.6); ctx.lineTo(16.6 - i * 1.6, -4 + i * 5.6); } ctx.lineTo(8, 22); ctx.lineTo(24, 22); ctx.fill();
      ctx.fillStyle = belly; ctx.beginPath(); ctx.moveTo(-13.6, 3); ctx.quadraticCurveTo(-13, 14, -4, 17.4); ctx.lineTo(0, 16.4); ctx.lineTo(4, 17.4); ctx.quadraticCurveTo(13, 14, 13.6, 3); ctx.quadraticCurveTo(0, -4, -13.6, 3); ctx.fill();
      ctx.fillStyle = mixHex(body, belly, 0.42); ctx.beginPath(); ctx.moveTo(0, -11.5); ctx.bezierCurveTo(5, -18, 18.5, -17, 18.4, -5.4); ctx.bezierCurveTo(18, 3.4, 7, 5.6, 0, 1.5); ctx.bezierCurveTo(-7, 5.6, -18, 3.4, -18.4, -5.4); ctx.bezierCurveTo(-18.5, -17, -5, -18, 0, -11.5); ctx.fill();   // le masque en cœur
      ctx.strokeStyle = rgba(dark, 0.35); ctx.lineWidth = 0.8; ctx.beginPath(); for(const s of [-1, 1]) for(let i = 0; i < 5; i++){ const a = -0.9 + i * 0.5; ctx.moveTo(s * (8.5 + Math.cos(a) * 7.8), -6 + Math.sin(a) * 7.8); ctx.lineTo(s * (8.5 + Math.cos(a) * 9.6), -6 + Math.sin(a) * 9.6); } ctx.stroke();
      ctx.fillStyle = shade(body, 0.18); for(const [x, y] of [[-2.8, -16.5], [2.6, -17], [0, -14.6]]){ ctx.beginPath(); ctx.arc(x, y, 0.9, 0, TAU); ctx.fill(); }
    }
    ctx.restore(); poilu(22, 20, 25, 0.06, 9); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
  });
  if(!hit) formShade(cx, cy, 21.6, 19.6, 0.75);   // v0.10.01 : volume, lumière du couchant (08b)
  ctx.strokeStyle = rgba(dark.startsWith('#') ? dark : '#18245a', 0.35); ctx.lineWidth = 1;
  for(let r = 0; r < 2; r++) for(let i = -1; i <= 1; i++){
    const vx = cx + i * 6 + (r ? 3 : 0), vy = cy + 3 + r * 6;
    ctx.beginPath(); ctx.moveTo(vx - 2.5, vy); ctx.lineTo(vx, vy + 2.5); ctx.lineTo(vx + 2.5, vy); ctx.stroke();
  }
  for(const s of [-1, 1]){
    const ex = cx + s * 8.5, ey = cy - 6;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.stroke();
    if(ko) continue;
    if(stunned){
      ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.beginPath();
      for(let k = 0; k < 18; k++){ const aa = k * 0.7 + frame * 0.2 * s, rr2 = k * 0.32; ctx.lineTo(ex + Math.cos(aa) * rr2, ey + Math.sin(aa) * rr2); }
      ctx.stroke();
    } else {
      const a = Math.atan2(player.y - ey, player.x - ex);
      ctx.fillStyle = warn || dive || fury ? '#ff3d3d' : (p2 ? '#ffb000' : '#ffcc33');
      ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 2, ey + Math.sin(a) * 2, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#14082a'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 2.6, ey + Math.sin(a) * 2.6, 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 2 - 1.5, ey + Math.sin(a) * 2 - 1.5, 0.9, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex - s * 7, ey - (p2 || warn || dive || fury ? 6 : 9)); ctx.lineTo(ex + s * 5, ey - (p2 || warn || dive || fury ? 11 : 9)); ctx.stroke();
  }
  if(ko) painEyes(cx - 8.5, cx + 8.5, cy - 6, 4, dark, 2.2);
  if(ko || fury || b.state === 'sweepWarn' || b.state === 'grab'){   // il crie
    ctx.fillStyle = '#4a0f24'; ctx.beginPath(); ctx.ellipse(cx, cy + 5, 4, 5, 0, 0, TAU); ctx.fill();
  }
  ctx.beginPath(); ctx.moveTo(cx - 4.4, cy - 1); ctx.quadraticCurveTo(cx, cy - 3.6, cx + 4.4, cy - 1); ctx.quadraticCurveTo(cx + 3.4, cy + 4.6, cx + 0.4, cy + 7.6); ctx.quadraticCurveTo(cx - 3.2, cy + 4.6, cx - 4.4, cy - 1); ctx.closePath();
  ctx.fillStyle = '#ffb02e'; ctx.fill(); ctx.strokeStyle = '#6a3a00'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.fillStyle = '#ffe08c'; ctx.beginPath(); ctx.moveTo(cx - 3, cy - 1); ctx.quadraticCurveTo(cx - 0.6, cy - 2.2, cx - 0.4, cy - 1.4); ctx.lineTo(cx - 0.9, cy + 3.4); ctx.quadraticCurveTo(cx - 2.8, cy + 1.6, cx - 3, cy - 1); ctx.fill();
  if(stunned || dive || sweeping || b.state === 'grab'){
    ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for(const s of [-1, 1]){ ctx.beginPath(); ctx.moveTo(cx + s * 7, cy + 18); ctx.lineTo(cx + s * 7, cy + 22); ctx.lineTo(cx + s * 4, cy + 24); ctx.moveTo(cx + s * 7, cy + 22); ctx.lineTo(cx + s * 10, cy + 24); ctx.stroke(); }
  }
  ctx.restore();
  if(b.state === 'dive' && b.vy > 5){   // le sillage du plongeon
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
    for(let i = 0; i < 4; i++){ const lx = cx - 18 + i * 12, ly = y - 26 - (frame * 3 + i * 11) % 18; ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 18); }
    ctx.stroke();
  }
  if(stunned && !b.dying){
    for(let i = 0; i < 3; i++){
      const a = frame * 0.12 + i * TAU / 3;
      ctx.fillStyle = '#ffe066'; star(cx + Math.cos(a) * 24, y - 6 + Math.sin(a) * 5, 3.4, frame * 0.1);
    }
  }
}

// v0.10.01 (petits PC) : effets légers : le Seigneur Pourpre (une vingtaine de tracés lissés) est peint dans une petite image,
// une fois sur deux, puis posé à sa place exacte à chaque image. Entrée, mort et gros plan (échelle) : comme d'habitude
const BOSS_IMG = {c:null, g:null, R:96, age:0, S:0, k:''};
toilesGardees(() => { BOSS_IMG.c = BOSS_IMG.g = null; BOSS_IMG.S = 0; });
function bossLeger(b){
  const m = ctx.getTransform(), S = m.a, B = BOSS_IMG, R = B.R;
  if(!LITE || CANVAS_UI || m.b || m.c || Math.abs(S - SCALE) > 1e-6 || m.d !== S || ctx.globalAlpha !== 1 || cine || b.dying){ drawEyeBoss(b); return; }
  const cx = ix(b) + b.w / 2, cy = iy(b) + b.h / 2, n = Math.ceil(R * 2 * S), k = b.hitT > 0 ? 'touché' : '';
  if(!B.c){ B.c = document.createElement('canvas'); B.g = toileCtx(B.c); }
  if(++B.age >= 2 || B.S !== S || B.k !== k){
    if(B.c.width !== n){ B.c.width = B.c.height = n; } else { B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.clearRect(0, 0, n, n); }
    const g = ctx; ctx = B.g; ctx.setTransform(S, 0, 0, S, (R - cx) * S, (R - cy) * S);
    try{ drawEyeBoss(b); } finally { ctx = g; }
    B.age = 0; B.S = S; B.k = k;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(B.c, Math.round(m.e + (cx - R) * S), Math.round(m.f + (cy - R) * S)); ctx.setTransform(m);
}
function drawBoss(){
  if(!boss || !boss.alive) return;
  const ap = boss.appear === undefined ? 1 : boss.appear;
  if(ap <= 0.01) return;
  ctx.save();
  drawBossMarks(boss);   // v0.10.01 : sous lui, où il va tomber ou passer (09b_spectacle_boss.js)
  if(ap < 1){
    // materialising during its entrance
    const s = Math.max(0.01, easeOutBack(ap)), cx = ix(boss) + boss.w / 2, cy = iy(boss) + boss.h / 2;
    ctx.globalAlpha = Math.min(1, ap * 1.6);
    ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
  }
  if(boss.dying){
    // the death scene: it shakes harder and harder, swells, then bursts (the magpie spins instead)
    const k = boss.dying, cx = ix(boss) + boss.w / 2, cy = iy(boss) + boss.h / 2;
    if(dieDraw(boss, k)){   // v0.10.01 : chaque boss a sa chute (09b)
      ctx.translate(cx, cy);
      if(k > BOSS_DIE - 6) ctx.globalAlpha *= Math.max(0, (BOSS_DIE - k) / 6);
    } else {
    ctx.translate(cx, cy);
    if(boss.mode === 'magpie') ctx.rotate(k < 40 ? k * 0.32 : Math.sin(k * 0.35) * 0.35);
    else {
      const amp = REDUCED ? 0 : Math.min(4, k / 12);
      ctx.translate((Math.random() - 0.5) * amp * 2, (Math.random() - 0.5) * amp);
      const sw = k > BOSS_DIE - 22 ? 1 + easeInCubic((k - (BOSS_DIE - 22)) / 22) * 0.4 : 1;
      ctx.scale(sw, sw);
      if(k > BOSS_DIE - 6) ctx.globalAlpha *= (BOSS_DIE - k) / 6;
    }
    }
    ctx.translate(-cx, -cy);
  }
  // v0.10.01 : changement de phase : il garde son ancienne allure pendant qu'il enrage, puis se transforme d'un coup
  // (sans le clignotement blanc de l'invincibilité, qui cachait sa nouvelle couleur)
  const rage = rageScene(), ph = boss.phase, inv = boss.inv;
  if(rage){ rageDraw(boss, rage); boss.inv = 0; if(rage < RAGE_AT) boss.phase = ph - 1; }
  if(boss.mode === 'slime') drawSlime(boss);
  else if(boss.mode === 'swoop') drawSwoop(boss);
  else if(boss.mode === 'gecko') drawGecko(boss);
  else if(boss.mode === 'yeti'){
    // shadows where icicles are about to fall
    // v63 : l'ombre est aussi dessinée sur les plateformes (la stalactite les traverse)
    for(const w of boss.warn || []){
      const a = 0.3 + 0.3 * Math.sin(frame * 0.5);
      ctx.fillStyle = `rgba(30,60,120,${a})`;
      for(const sy of yetiSurfaces(w.x)){ ctx.beginPath(); ctx.ellipse(w.x, sy, 12, 3, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = `rgba(200,236,255,${a + 0.3})`; ctx.beginPath(); ctx.moveTo(w.x - 5, 2); ctx.lineTo(w.x, 16); ctx.lineTo(w.x + 5, 2); ctx.closePath(); ctx.fill();
    }
    drawYetiLandShadow(boss);
    drawYeti(boss);
  }
  else if(boss.mode === 'magpie') drawMagpie(boss);
  else bossLeger(boss);
  boss.phase = ph; boss.inv = inv;
  ctx.restore();
  drawBossWeak(boss);
  if(boss.dying) drawKO(boss);
}
// "K.O. !" pops above the beaten boss while little stars spin around its head
// v63 : les surfaces (sol + plateformes) sous un x donné
function yetiSurfaces(x){
  const out = [FLOOR];
  for(const q of platforms) if(!q.solid && !q.gone && x > q.x && x < q.x + q.w && q.y < FLOOR - 4) out.push(q.y);
  return out;
}
// v63 : l'ombre qui annonce où le Yéti va retomber : elle apparaît dès qu'il s'accroupit, grossit et fonce pendant le vol
function drawYetiLandShadow(b){
  if(b.state !== 'crouch' && b.state !== 'jump') return;
  const k = b.state === 'crouch' ? 0.25 * (1 - b.stT / (b.crouchMax || 30)) : 0.25 + 0.75 * Math.min(1, b.lt / YETI_FLY);
  const sx = b.lx1 + b.w / 2, sy = b.ly1 + b.h, pulse = 0.5 + 0.5 * Math.sin(frame * 0.35);
  ctx.save();
  ctx.fillStyle = `rgba(10,28,80,${0.32 + 0.38 * k})`;
  ctx.beginPath(); ctx.ellipse(sx, sy, 14 + 18 * k, 3.5 + 2.5 * k, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(223,244,255,${0.55 + 0.45 * pulse})`; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(sx, sy, 34, 7.5, 0, 0, TAU); ctx.stroke();
  // une flèche au-dessus (plus haut que la tête de XELIAX) : « il arrive ici »
  const ay = sy - 50 - 5 * pulse;
  ctx.fillStyle = `rgba(191,230,255,${0.55 + 0.4 * pulse})`;
  ctx.strokeStyle = 'rgba(20,50,110,0.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(sx - 9, ay); ctx.lineTo(sx + 9, ay); ctx.lineTo(sx, ay + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawKO(b){
  const k = b.dying, cx = ix(b) + b.w / 2, top = iy(b) - 8;
  const life = b.mode === 'magpie' ? 90 : BOSS_DIE;
  if(k > life) return;
  const fade = clamp((life - k) / 14, 0, 1);
  ctx.save(); ctx.globalAlpha = fade;
  for(let i = 0; i < 3; i++){
    const a = k * 0.16 + i * TAU / 3;
    ctx.fillStyle = i === 1 ? '#ffffff' : '#ffe066'; star(cx + Math.cos(a) * (b.w * 0.45 + 6), top + Math.sin(a) * 5, 3.6, k * 0.12 + i);
  }
  const s = REDUCED ? 1 : easeOutBack(clamp(k / 12, 0, 1)) * (1 + 0.05 * Math.sin(k * 0.3));
  ctx.translate(cx, top - 26); ctx.rotate(-0.08); ctx.scale(s, s);
  outlined('K.O. !', 0, 0, 26, '#ffe066', '#3a1030', 6, FD, 400, 'center');
  ctx.restore();
}

// a patch of burning floor: it flares up, flickers, then dies down
function drawFire(f){
  const grow = Math.min(1, f.t / 10) * Math.min(1, (f.max - f.t) / 20);
  if(grow <= 0) return;
  if(f.acid){
    // a bubbling puddle of green acid
    softGlow(f.x + f.w / 2, FLOOR - 4, f.w * 0.8, 12 * grow, '120,230,70', 0.45 * grow);
    ctx.fillStyle = 'rgba(110,220,60,' + (0.85 * grow) + ')';
    ctx.beginPath(); ctx.ellipse(f.x + f.w / 2, FLOOR - 2, f.w / 2 + 2, 6 * grow, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(200,255,140,' + (0.8 * grow) + ')';
    for(let i = 0; i < 3; i++){ const ph = frame * 0.12 + f.seed + i * 2.1, bx = f.x + 8 + i * (f.w - 16) / 2, by = FLOOR - 5 - Math.abs(Math.sin(ph)) * 6 * grow; ctx.beginPath(); ctx.arc(bx, by, 2.2 * grow, 0, TAU); ctx.fill(); }
    return;
  }
  softGlow(f.x + f.w / 2, FLOOR - 6, f.w * 0.8, 16 * grow, '255,140,40', 0.45 * grow);
  const n = 5;
  for(let i = 0; i < n; i++){
    const x = f.x + 4 + (i + 0.5) * (f.w - 8) / n, ph = frame * 0.32 + f.seed + i * 1.7;
    const h = (12 + Math.sin(ph) * 4 + (i % 2) * 5) * grow, w = 6.5 * grow;
    ctx.fillStyle = '#ff6a1f';
    ctx.beginPath(); ctx.moveTo(x - w, FLOOR); ctx.quadraticCurveTo(x - w * 0.9, FLOOR - h * 0.5, x + Math.sin(ph * 1.3) * 2, FLOOR - h); ctx.quadraticCurveTo(x + w * 0.9, FLOOR - h * 0.5, x + w, FLOOR); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd25a';
    ctx.beginPath(); ctx.moveTo(x - w * 0.5, FLOOR); ctx.quadraticCurveTo(x - w * 0.4, FLOOR - h * 0.35, x + Math.sin(ph * 1.3), FLOOR - h * 0.6); ctx.quadraticCurveTo(x + w * 0.4, FLOOR - h * 0.35, x + w * 0.5, FLOOR); ctx.closePath(); ctx.fill();
  }
}

let RISE_GRAD = null;
function drawRisingLava(){
  const top = lavaY;
  if(top > camY + H + 20) return;
  const wave = x => top + Math.sin(x * 0.045 + frame * 0.08) * 4 + Math.sin(x * 0.11 - frame * 0.05) * 2;
  // v0.10.01 (petits PC) : le dégradé ne couvre que ses 146 px (+ 4 de recouvrement) ; en dessous, un aplat de sa dernière
  // couleur (même image ; un dégradé plein écran coûte cher sans carte graphique)
  const yb = camY + H + 40, yg = Math.min(yb, top - 6 + 150);
  ctx.beginPath(); ctx.moveTo(0, yg);
  for(let x = 0; x <= W; x += 8) ctx.lineTo(x, wave(x));
  ctx.lineTo(W, yg); ctx.closePath();
  // v63 (perf) : le dégradé est créé une seule fois (de 0 à 146 px) et suit la lave par la transformation du remplissage
  if(!RISE_GRAD){
    RISE_GRAD = ctx.createLinearGradient(0, 0, 0, 146);
    RISE_GRAD.addColorStop(0, '#fff1a8'); RISE_GRAD.addColorStop(0.08, '#ffb03a'); RISE_GRAD.addColorStop(0.3, '#ff5a1f'); RISE_GRAD.addColorStop(1, '#6a0f08');
  }
  ctx.save(); ctx.translate(0, top - 6); ctx.fillStyle = RISE_GRAD; ctx.fill(); ctx.restore();
  if(yb > top + 140){ ctx.fillStyle = '#6a0f08'; ctx.fillRect(0, top + 140, W, yb - top - 140); }
  // v0.10.01 : croûte et coulées sous la vague (bande gardée en image, 08b), bord lumineux épais
  laveCroute(0, W, top + 7, 0.3);
  ctx.beginPath(); for(let x = 0; x <= W; x += 8) ctx.lineTo(x, wave(x) + 2.2);
  ctx.strokeStyle = 'rgba(255,214,110,0.6)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,245,200,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); for(let x = 0; x <= W; x += 8){ if(x === 0) ctx.moveTo(x, wave(x)); else ctx.lineTo(x, wave(x)); } ctx.stroke();
  lavaBubbles(12, i => { const bx = 10 + hash(i * 11) * (W - 20); return [bx, wave(bx) + 1]; }, 77);
}

// v62 : la lave monte : une lueur de chaleur pulse au bas de l'écran, plus forte à mesure qu'elle approche
// (même quand on ne la voit pas encore). Un seul drawImage du halo en cache (softGlow → glowSprite).
function drawLavaHeat(cy){
  if(!room.lava || lavaY > 1e8 || (boss && boss.alive && !boss.dying)) return;   // pendant le combat, la lave attend : pas de lueur
  const d = lavaY - cy - H;                         // > 0 : la lave est encore sous l'écran
  const k = clamp(1 - d / 260, 0, 1);
  if(k <= 0) return;
  const pulse = REDUCED ? 1 : 0.82 + 0.18 * Math.sin(frame * 0.09);
  const y = Math.min(H + 6, lavaY - cy + 20);
  ctx.globalCompositeOperation = 'lighter';         // une lumière qui s'ajoute (plus chaude que si elle recouvrait le décor)
  softGlow(W / 2, y, W * 0.8, 110 + 60 * k, '255,110,40', 0.55 * k * pulse);
  ctx.globalCompositeOperation = 'source-over';
}

// v0.10.01 (fluidité) : l'éclair est dessiné une fois en quatre images (de la largeur de l'écran), montrées tour à tour, trois
// étapes chacune comme avant ; la lueur qui pulse est une colonne étirée. Deux drawImage au lieu de deux tracés de 65 points
const BARRIERE = {k:0, img:[], lueur:null};
toilesGardees(() => { BARRIERE.k = 0; });
function barriereImages(k){
  BARRIERE.k = k; BARRIERE.img = [];
  for(let v = 0; v < 4; v++){
    const c = document.createElement('canvas'); c.width = Math.ceil((W + 40) * k); c.height = Math.ceil(28 * k);
    const g = toileCtx(c); g.setTransform(k, 0, 0, k, 0, 14 * k);
    for(const [col, lw, amp] of [['rgba(255,120,180,0.9)', 3, 4], ['#ffffff', 1.2, 2.5]]){
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      for(let x = 0; x <= W + 50; x += 10) g.lineTo(x, (hash(x * 3 + v * 101) - 0.5) * amp * 2);
      g.stroke();
    }
    BARRIERE.img.push(c);
  }
  const c = BARRIERE.lueur = document.createElement('canvas'), h = Math.ceil(28 * k); c.width = 1; c.height = h;
  const g = toileCtx(c), q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, 'rgba(255,60,120,0)'); q.addColorStop(0.5, 'rgba(255,60,120,1)'); q.addColorStop(1, 'rgba(255,60,120,0)');
  g.fillStyle = q; g.fillRect(0, 0, 1, h);
}
function drawBarrier(){
  const m = ctx.getTransform(), k = m.a, xa = Math.max(0, viewX - 20), xb = Math.min(room.w, viewX + W + 20);
  if(xb <= xa) return;
  if(Math.abs(BARRIERE.k - SCALE) > 1e-6) barriereImages(SCALE);
  const im = BARRIERE.img[Math.floor(frame / 3) % 4], h = im.height, r = k / SCALE;   // r > 1 : gros plan de la fin
  const X = Math.round(m.e + xa * k), Y = Math.round(m.f + room.barrierY * m.d - h * r / 2), w = Math.min(im.width, Math.round((xb - xa) * SCALE)), ga = ctx.globalAlpha;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = ga * (0.4 + 0.15 * Math.sin(frame * 0.3));
  const li = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(BARRIERE.lueur, X, Y, w * r, h * r); ctx.imageSmoothingEnabled = li;
  ctx.globalAlpha = ga;
  ctx.drawImage(im, 0, 0, w, h, X, Y, w * r, h * r);
  ctx.setTransform(m);
}

// ce qui passe devant XELIAX (éclats, étincelles, anneaux…) ; le reste est déjà dessiné derrière lui (drawDustBack)
function drawParticles(){ fxPass(false); }
// les particules à dessin propre (peu nombreuses), appelées par fxPass (07c_effets.js)
function drawOddParticle(p, x, y, a){
    switch(p.type){
      case 'corpse': case 'trophy': case 'cadenas': drawAnimParticle(p, x, y, a); break;   // 07b_animations.js
      case 'eye':
        ctx.globalAlpha = Math.min(1, a * 2);
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.85, p.size, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = HERO.line; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = HERO.line; ctx.beginPath(); ctx.arc(1.2, 1.2, 1.6, 0, TAU); ctx.fill();
        ctx.restore(); break;
      case 'confetti':
        ctx.globalAlpha = Math.min(1, a * 3); ctx.fillStyle = p.color;
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillRect(-1.5, -2.5 * Math.abs(Math.cos(p.rot * 2)), 3, 5 * Math.abs(Math.cos(p.rot * 2)) + 0.5); ctx.restore(); break;
      case 'feather':   // v0.10.01 : une plume qui tombe en se balançant (09b)
        ctx.globalAlpha = Math.min(1, a * 2.5); ctx.fillStyle = p.color;
        ctx.save(); ctx.translate(x + Math.sin(p.life * 0.11) * 5, y); ctx.rotate(p.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.32, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-p.size, 0); ctx.lineTo(p.size * 0.8, 0); ctx.stroke();
        ctx.restore(); break;
      case 'crown':     // la couronne du Roi Gluant, seule
        ctx.globalAlpha = Math.min(1, a * 4);
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); drawCrown(); ctx.restore(); break;
      case 'soul': {
        // a little ghost drifting up and away, wobbling, with two dazed eyes
        const wob = Math.sin((p.max - p.life) * 0.12) * 6, sz = p.size;
        ctx.globalAlpha = Math.min(1, a * 1.4) * 0.85;
        ctx.save(); ctx.translate(x + wob, y);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, sz, Math.PI, 0);
        for(let i = 0; i <= 4; i++) ctx.lineTo(sz - i * sz / 2, sz * 0.9 + (i % 2 ? -3 : 2));
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = p.color; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = '#3a2a5a'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        for(const s of [-1, 1]){ const ex = s * 4, ey = -2; ctx.beginPath(); ctx.moveTo(ex - 2, ey - 2); ctx.lineTo(ex + 2, ey + 2); ctx.moveTo(ex + 2, ey - 2); ctx.lineTo(ex - 2, ey + 2); ctx.stroke(); }
        ctx.restore(); break;
      }
      case 'splat':
        ctx.globalAlpha = a; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.ellipse(x, y - 1.5, p.size * (1 + (1 - a) * 0.25), 3, 0, 0, TAU); ctx.fill(); break;
    }
}

function drawPopups(){
  for(const p of popups){
    const k = p.t / 50;
    const s = p.t < 8 ? easeOutBack(p.t / 8) : 1;
    const a = p.t > 35 ? 1 - (p.t - 35) / 15 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = `700 11.5px ${FU}`;
    const half = txtIcW(p.text, 11.5, 700) / 2 + 6;   // v64 : « +1 » suivi de la pièce dessinée
    ctx.translate(clamp(p.x, viewX + half, viewX + W - half), p.y - easeOutCubic(Math.min(1, k * 1.6)) * 16);
    ctx.scale(s, s);
    txtIc(p.text, 0, 0, 11.5, p.color, 700, 'center', FU, '#1d1442', 3);
    ctx.restore();
  }
}

let HOT_GRAD = null;
function drawHotFloor(hf){
  if(hf.lava) drawLavaPool({x:hf.x0, y:hf.y - 4, w:hf.x1 - hf.x0, lava:true});
  const y = hf.y, w = hf.x1 - hf.x0, pulse = 0.55 + 0.25 * Math.sin(frame * 0.12);
  if(!HOT_GRAD){ HOT_GRAD = ctx.createLinearGradient(0, 0, 0, 24); HOT_GRAD.addColorStop(0, 'rgba(255,90,40,0)'); HOT_GRAD.addColorStop(1, 'rgba(255,120,40,1)'); }
  const ga = ctx.globalAlpha;   // le même dégradé d'une image à l'autre : il pulse par globalAlpha
  ctx.save(); ctx.translate(hf.x0, y - 18); ctx.globalAlpha = ga * pulse; ctx.fillStyle = HOT_GRAD; ctx.fillRect(0, 0, w, 24); ctx.restore();
  ctx.fillStyle = `rgba(255,200,90,${pulse})`; ctx.fillRect(hf.x0, y, w, 3);
  if(fxTick && frame % 4 === 0) particles.push({x:hf.x0 + Math.random() * w, y:y - 2, vx:(Math.random() - 0.5) * 0.4, vy:-0.7 - Math.random(), life:28, max:28, color:Math.random() < 0.5 ? '#ffb347' : '#ff6a3c', grav:-0.01, size:2.4, type:'dot'});
}

// v54 : on ne dessine que ce qui touche l'écran (marge m en px du jeu, pour les halos, la secousse, les parachutes…)
function onView(x, y, w, h, m){ return x + w > viewX - m && x < viewX + W + m && y + h > viewY - m && y < viewY + H + m; }
// piques : au sol pas de h (pointes de 11 px, chaînes jusqu'à 140 px au-dessus), sur un mur pas de w, lave jusqu'au bas de la salle
function spikesOnView(s){
  if(s.side) return onView(s.x - 12, s.y, 24, s.h, 40);
  if(s.lava) return onView(s.x - 40, s.y - 60, s.w + 80, room.h + 90 - s.y, 40);
  return onView(s.x - 3, s.y - 145, s.w + 6, 165, 40);
}
// v0.10.01 (petits PC) : effets légers : un bassin de lave (vagues, croûte, bulles : une cinquantaine de tracés) est peint dans
// un calque un peu plus large que l'écran, refait une image sur trois (la vague avance à 20 images par seconde), ou dès que
// la vue a glissé de plus de 20 unités ; le reste du temps, une simple copie. draw(o) le dessine comme d'habitude
let CALQUES = new WeakMap();
const CALQUE_M = 24;
toilesGardees(() => { CALQUES = new WeakMap(); });
function calqueLent(o, x, y, w, draw){
  const m = ctx.getTransform(), S = m.a;
  if(!LITE || CANVAS_UI || m.b || m.c || m.a !== m.d || Math.abs(S - SCALE) > 1e-6 || ctx.globalAlpha !== 1){ draw(o); return; }
  let L = CALQUES.get(o);
  if(!L){ L = {c:document.createElement('canvas'), age:9, S:0, vx:0, vy:0}; L.g = toileCtx(L.c); CALQUES.set(o, L); }
  if(++L.age >= 3 || L.S !== S || L.lava !== o.lava || Math.abs(viewX - L.vx) > 20 || Math.abs(viewY - L.vy) > 20){
    L.x = Math.max(x - 40, viewX - CALQUE_M); L.y = Math.max(y - 60, viewY - CALQUE_M);
    const cw = Math.ceil((Math.min(x + w + 40, viewX + W + CALQUE_M) - L.x) * S), ch = Math.ceil((viewY + H + CALQUE_M - L.y) * S);
    if(cw < 1 || ch < 1) return;
    if(L.c.width !== cw || L.c.height !== ch){ L.c.width = cw; L.c.height = ch; } else { L.g.setTransform(1, 0, 0, 1, 0, 0); L.g.clearRect(0, 0, cw, ch); }
    const g = ctx; ctx = L.g; ctx.setTransform(S, 0, 0, S, -L.x * S, -L.y * S);
    try{ draw(o); } finally { ctx = g; }
    L.age = 0; L.S = S; L.lava = o.lava; L.vx = viewX; L.vy = viewY;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(L.c, Math.round(m.e + L.x * S), Math.round(m.f + L.y * S)); ctx.setTransform(m);
}
function drawWorld(){
  PL_M = ctx.getTransform(); plFrame();   // v63 (perf) : budget de cuisson de l'image (08_dessin_monde.js)
  drawConstellation();   // v64 : la trajectoire idéale dessinée en étoiles (salle `constellation`, 08_dessin_monde.js)
  for(const p of platforms) if(p.move && (p.move.axis === 'x' ? onView(p.move.min, p.y, p.move.max - p.move.min + p.w, p.h, 20) : onView(p.x, p.move.min, p.w, p.move.max - p.move.min + p.h, 20))) drawRail(p);
  // v0.10 (perf) : panneaux, drapeaux, porte et personnages seulement s'ils sont à l'écran
  for(const s of signs) if(onView(s.x, s.y - 40, 24, 80, 30)) drawSign(s);
  for(const c of checkpoints) if(onView(c.x, c.y - 50, 30, 100, 30)) drawCheckpoint(c);
  if(door && onView(door.x, door.y, door.w, door.h, 80)) drawDoor();
  // v64 : d'abord les blocs fixes et leurs raccords (blocs qui se touchent fondus en un seul, 08_dessin_monde.js),
  // puis tout ce qui bouge ou change (plateformes mobiles, fragiles, planches…) par-dessus : un raccord ne doit
  // jamais recouvrir une plateforme qui passe devant
  mechDrawBack();   // v64 : herses et cordes des contrepoids, derrière les blocs (05g_mecanismes.js)
  platJoins();   // côtés soudés : sans lumière ni ombre de bord (08_dessin_monde.js)
  for(const p of platforms) if(platStill(p) && onView(ix(p), iy(p), p.w, p.h, 110)) drawPlatformCut(p);
  drawPlatSeams();
  for(const p of platforms) if(!p.mech && !platStill(p) && onView(ix(p), iy(p), p.w, p.h, 110)) drawPlatform(p);
  mechDrawFront();   // v64 : ponts-levis, dalles-boutons, cibles
  for(const s of springs){
    // ressort posé sur une plateforme : caché quand elle a disparu, dessiné à sa position interpolée, avec son tremblement
    // et son apparition (08_dessin_monde.js, drawSpringOn)
    if(s.ride){ if(!springOff(s) && onView(s.x, s.y, s.w, s.h, 60)) drawSpringOn(s); }
    else if(onView(s.x, s.y, s.w, s.h, 60)) drawSpring(s);
  }
  for(const s of spikes){
    // piques sur une plateforme mobile : dessinées à la position interpolée de la plateforme (pas de saccade à 120 Hz+)
    if(s.ride){ const x = s.x, y = s.y; s.x = ix(s.ride) + s.rdx; s.y = iy(s.ride) + s.rdy; if(spikesOnView(s)) drawSpikes(s); s.x = x; s.y = y; }
    else if(spikesOnView(s)){ if(s.lava) calqueLent(s, s.x, s.y, s.w, drawSpikes); else drawSpikes(s); }
  }
  for(const f of fires) if(onView(f.x, FLOOR - 60, f.w, 70, 120)) drawFire(f);
  if(room.hotFloor && boss && boss.alive) calqueLent(room.hotFloor, room.hotFloor.x0, room.hotFloor.y, room.hotFloor.x1 - room.hotFloor.x0, drawHotFloor);
  for(const n of npcs) if(onView(n.x - 60, n.y - 90, 140, 140, 40)) drawNpc(n, n.x + 13, n.y, 1, !!(talk && talk.npc === n && talk.chars < talk.data.lines[talk.line].length), state === 'title' || player.x + player.w / 2 >= n.x + 13 ? 1 : -1);
  for(const c of coins) if(!c.got && onView(c.x, c.y, 0, 0, 40)) drawCoin(c);
  for(const p of powerUps) if(!p.got && onView(p.x, p.y, 20, 20, 80)) drawPowerUp(p);
  for(const o of flips) if(onView(o.x, o.y, o.w, o.h, 60)) drawFlip(o);
  if(key && !key.got) drawKey(key);
  for(const t of turrets) if(t.alive && onView(t.x, t.y, t.w, t.h, 100)) drawTurret(t);
  for(const e of enemies) if(e.alive && onView(ix(e), iy(e), e.w, e.h, 100)){ ombreEnnemi(e); drawEnemy(e); }
  for(const b of bats) if(b.alive && onView(ix(b), iy(b), b.w, b.h, 100)) drawBat(b);
  drawBoss();
  for(const s of shots) drawShot(s);
  for(const b of bullets) drawBullet(b);
  mechDrawPours();   // v64 : mâchicoulis
  drawSrGhost();
  drawPlayer();
  drawChargeRing();   // v63 : l'anneau du super tir qui se remplit (05e_cadenas.js)
  drawSteal();
  if(room.lava) drawRisingLava();
  if(barrierOn()) drawBarrier();
  drawParticles();
  drawPopups();
  platWarm();   // v63 (perf) : précuisson avec le reste du budget
  PL_M = null;
}
// v0.10.01 : tout ce qui se lit dans le monde (bulles des panneaux, « Parler », cadenas, pensées de XELIAX, cri du boss) : posé
// après l'éclairage, à la même place, pour rester blanc et net (drawScene, 14)
function drawBulles(){
  if(state === 'play'){ for(const s of signs) drawSignBubble(s); for(const n of npcs) drawNpcPrompt(n); drawLockHints(); }
  drawIdleBubble();
  drawBossShout();   // v55 : « Nonnnn, tu vas le payerrr !! »
}

