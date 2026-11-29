// =====================================================================
//  v63 : LA PORTE AU CADENAS (4-1 Les Portes) : on y apprend le super tir
//  Un mur `{hp:1, lock:true}` est une porte en bois fermée par un gros cadenas.
//  - un tir normal rebondit : « tink », le cadenas tremble, et une bulle montre
//    « Garde [touche de tir] » (la touche choisie, ou le bouton de la manette) ;
//  - pendant la charge, un anneau se remplit autour de XELIAX ET autour du cadenas ;
//    plein, la bulle dit « Lâche ! » ;
//  - un super tir casse le cadenas (puis la porte, comme une porte en bois).
// =====================================================================

// la touche de tir à dessiner : la touche choisie au clavier, ou le bouton X / Carré de la manette
const shootCap = () => PAD.on ? '@x' : keyName('shoot');
// la charge de XELIAX, de 0 à 1
const chargeK = () => clamp((player.charge || 0) / CHARGE_FULL, 0, 1);

// un tir normal sur le cadenas : il rebondit
function lockTink(g, s){
  g.tink++; g.shake = 10; g.flash = 4;
  SFX.ting(); addShake(1);
  const cx = g.x + g.w / 2, cy = lockY(g);
  burst(cx - 6, cy, 7, '#fff4c2', 2.2, 14, 0, 2.2, 'star');
  popup(cx, cy - 26, 'tink !', '#d9e4ff');
  // l'éclat repart vers XELIAX
  particles.push({x:s.x + s.w / 2, y:s.y + s.h / 2, vx:-Math.sign(s.vx || 1) * 3, vy:-1.6, life:16, max:16, color:'#ffd54a', grav:0.15, size:2.2, type:'dot'});
}
// un super tir : le cadenas saute
function lockBreak(g){
  g.lock = false;
  const cx = g.x + g.w / 2, cy = lockY(g);
  ring(cx, cy, '#ffd54a', 6, 46, 24);
  burst(cx, cy, 16, '#ffd54a', 3.4, 32, 0.12, 3, 'star');
  for(let i = 0; i < 2; i++) particles.push({x:cx + (i ? 6 : -6), y:cy, vx:(i ? 2 : -2), vy:-4, life:46, max:46, color:'#c9a23a', grav:0.3, size:5, type:'crumb', rot:0, vr:i ? 0.3 : -0.3});
  popup(cx, cy - 30, 'Clac !', '#ffd54a');
  SFX.door(); addShake(5);
}
// hauteur du cadenas : au milieu de la porte
const lockY = g => g.y + g.h * 0.5;
// XELIAX est-il assez près pour que la bulle ait du sens (même salle, à moins de 360 px)
const lockNear = g => Math.abs(player.x + player.w / 2 - (g.x + g.w / 2)) < 360;

// dessiné par drawGate, par-dessus les planches
function drawLock(p, x, y, w, h){
  if(!p.lock) return;
  const cx = x + w / 2 + (p.shake > 0 ? Math.sin(p.shake * 2.4) * 2.2 : 0), cy = y + h * 0.5;
  // deux chaînes en croix sur la porte : elle ne s'ouvre pas comme les autres
  ctx.save();
  ctx.strokeStyle = '#7d809c'; ctx.lineWidth = 2.6; ctx.setLineDash([4, 2]);
  ctx.beginPath(); ctx.moveTo(x + 2, y + 10); ctx.lineTo(x + w - 2, cy + 10); ctx.moveTo(x + w - 2, y + 10); ctx.lineTo(x + 2, cy + 10);
  ctx.moveTo(x + 2, y + h - 10); ctx.lineTo(x + w - 2, cy - 10); ctx.moveTo(x + w - 2, y + h - 10); ctx.lineTo(x + 2, cy - 10); ctx.stroke();
  ctx.restore();
  // l'anneau de charge autour du cadenas : il monte avec celle de XELIAX quand il est tout près
  const k = lockNear(p) ? chargeK() : 0;
  if(k > 0){
    const full = k >= 1, pulse = full ? 0.5 + 0.5 * Math.sin(frame * 0.4) : 0;
    const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
    gr.addColorStop(0, `rgba(255,213,74,${0.45 * k + 0.2 * pulse})`); gr.addColorStop(1, 'rgba(255,213,74,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, TAU); ctx.fill();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, TAU); ctx.stroke();
    ctx.strokeStyle = full ? '#ffd54a' : '#b9a2ff'; ctx.lineWidth = 3 + pulse;
    ctx.beginPath(); ctx.arc(cx, cy, 19, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  }
  // le cadenas : anse en fer, corps doré, trou de serrure qui s'allume avec la charge
  ctx.save(); ctx.translate(cx, cy);
  ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(-7, -8); ctx.arc(0, -8, 7, Math.PI, 0); ctx.lineTo(7, -2); ctx.stroke();
  ctx.strokeStyle = '#b7bad0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(-7, -8); ctx.arc(0, -8, 7, Math.PI, 0); ctx.lineTo(7, -2); ctx.stroke();
  const body = ctx.createLinearGradient(0, -4, 0, 14);
  body.addColorStop(0, p.flash > 0 ? '#ffffff' : '#ffe27a'); body.addColorStop(1, '#b07a12');
  rr(-11, -4, 22, 18, 4); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = k > 0 ? `rgb(${255},${Math.round(120 + 100 * k)},${Math.round(60 * k)})` : '#2a1a08';
  ctx.beginPath(); ctx.arc(0, 3, 2.8, 0, TAU); ctx.fill(); ctx.fillRect(-1.2, 3, 2.4, 6);
  ctx.restore();
}

// la bulle au-dessus du cadenas, après le premier « tink » : « Garde [J] », puis « Lâche ! » quand c'est plein
function drawLockHints(){
  if(state !== 'play') return;
  for(const g of solids){
    if(!g.lock || g.gone || !g.tink || !lockNear(g)) continue;
    const k = chargeK(), full = k >= 1, cap = shootCap();
    ctx.font = `700 12px ${FU}`;
    const word = full ? 'Lâche !' : 'Garde', ww = ctx.measureText(word).width, cw = full ? 0 : capW(cap);
    const iw = 18, bw = 12 + iw + 6 + ww + (full ? 0 : 6 + cw) + 12, bh = 26;
    const cx = g.x + g.w / 2, by = g.y - 44 + Math.sin(frame * 0.08) * 1.5, bx = cx - bw / 2;
    ctx.save();
    rr(bx, by, bw, bh, 10); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#1d1442'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 5, by + bh - 0.8); ctx.lineTo(cx, by + bh + 7); ctx.lineTo(cx + 5, by + bh - 0.8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 5, by + bh); ctx.lineTo(cx, by + bh + 7); ctx.lineTo(cx + 5, by + bh); ctx.stroke();
    // petite icône : un anneau qui se remplit (la vraie charge si XELIAX charge, sinon il se remplit en boucle pour montrer l'idée)
    const ik = k > 0 ? k : (frame % 90) / 70, icx = bx + 12 + iw / 2, icy = by + bh / 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(29,20,66,0.18)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(icx, icy, 7, 0, TAU); ctx.stroke();
    ctx.strokeStyle = ik >= 1 ? '#e0a800' : '#8a6cff';
    ctx.beginPath(); ctx.arc(icx, icy, 7, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, ik)); ctx.stroke();
    ctx.fillStyle = '#1d1442'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `700 12px ${FU}`;
    ctx.fillText(word, bx + 12 + iw + 6, icy + 0.5);
    ctx.textBaseline = 'alphabetic';
    if(!full) keycap(cap, bx + 12 + iw + 6 + ww + 6, icy + 4.5);
    ctx.restore();
  }
}

// l'anneau de charge autour de XELIAX (partout où il a l'arme) : on voit que ça monte, et quand c'est prêt
function drawChargeRing(){
  const c = player.charge || 0;
  if(c < 8 || !canShoot || player.dead) return;
  const k = chargeK(), full = k >= 1, pulse = full ? 0.5 + 0.5 * Math.sin(frame * 0.4) : 0;
  const x = ix(player) + player.w / 2, y = iy(player) + player.h / 2, r = 21 + pulse * 1.5;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = full ? '#ffd54a' : '#b9a2ff'; ctx.lineWidth = 2.5 + pulse;
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  if(full){ ctx.globalAlpha = 0.1 + 0.1 * pulse; ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(x, y, r - 3, 0, TAU); ctx.fill(); }
  ctx.restore();
}
