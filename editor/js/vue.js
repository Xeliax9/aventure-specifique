// La vue : caméra (zoom, déplacement), calque d'édition par-dessus le rendu du moteur, outils à la souris.
// Le moteur (iframe #moteur, ?pont=vue) dessine la salle à la même caméra ; ce calque dessine seulement les aides :
// sélection, poignées, liens ennemi → plateforme, trajets des plateformes mobiles et des chauves-souris, lave, grille.
'use strict';
(function(){
const cv = document.getElementById('calque'), g = cv.getContext('2d');
const V = ED.vue = {cv, g, w:1, h:1, dpr:1, dirty:true, drag:null, hover:null, space:false};
const COL = {sel:'#ffd54a', hov:'#a99bf0', link:'#7dd3fc', rail:'#f6c86a', bat:'#c4a7ff', lava:'#ff6a3c', err:'#e8553d', grid:'rgba(169,155,240,0.10)', grid2:'rgba(169,155,240,0.22)', room:'#a99bf0'};

// ---------------------------------------------------------------- caméra
const toW = (sx, sy) => [sx / ED.cam.z + ED.cam.x, sy / ED.cam.z + ED.cam.y];
const toS = (wx, wy) => [(wx - ED.cam.x) * ED.cam.z, (wy - ED.cam.y) * ED.cam.z];
V.toW = toW; V.toS = toS;
V.camChanged = () => { V.dirty = true; ED.sendCam && ED.sendCam(); const z = document.getElementById('zoomTxt'); if(z) z.textContent = Math.round(ED.cam.z * 100) + ' %'; };
V.fit = () => {   // toute la salle dans la vue
  const W = room().width || ED.W, H = room().height || ED.H, m = 30;
  const z = Math.min((V.w - m * 2) / W, (V.h - m * 2) / H, 2);
  ED.cam.z = Math.max(0.1, z);
  ED.cam.x = W / 2 - V.w / 2 / ED.cam.z; ED.cam.y = H / 2 - V.h / 2 / ED.cam.z;
  V.camChanged();
};
V.centerOn = (x, y, z) => {
  if(z) ED.cam.z = z;
  ED.cam.x = x - V.w / 2 / ED.cam.z; ED.cam.y = y - V.h / 2 / ED.cam.z;
  V.camChanged();
};
V.zoomAt = (sx, sy, f) => {
  const [wx, wy] = toW(sx, sy);
  ED.cam.z = Math.max(0.1, Math.min(8, ED.cam.z * f));
  ED.cam.x = wx - sx / ED.cam.z; ED.cam.y = wy - sy / ED.cam.z;
  V.camChanged();
};
function resize(){
  const r = cv.getBoundingClientRect();
  V.dpr = window.devicePixelRatio || 1; V.w = Math.max(1, r.width); V.h = Math.max(1, r.height);
  cv.width = Math.round(V.w * V.dpr); cv.height = Math.round(V.h * V.dpr);
  V.dirty = true;
}
new ResizeObserver(resize).observe(cv);
resize();

// ---------------------------------------------------------------- magnétisme
const altFree = () => V.alt;
V.snap = v => { const s = ED.grid; return !s || altFree() ? Math.round(v) : Math.round(v / s) * s; };
// aimant aux bords des autres éléments : renvoie le décalage à ajouter (ou 0)
function edgeSnap(vals, axis, skip){
  if(!ED.edges || altFree()) return 0;
  const th = 6 / ED.cam.z;
  let best = 0, bd = th + 1;
  for(const ref of ED.all()){
    // seulement les éléments de construction (plateformes, murs, rideaux, piques) : pas les pièces ni les objets
    if(skip(ref) || !['platforms', 'walls', 'flips', 'spikes'].includes(ref.l)) continue;
    const b = ED.box(ref); if(!b) continue;
    const edges = axis === 'x' ? [b.x, b.x + b.w] : [b.y, b.y + b.h];
    for(const v of vals) for(const e of edges){ const d = e - v; if(Math.abs(d) < bd){ bd = Math.abs(d); best = d; } }
  }
  const W = room().width || ED.W, H = room().height || ED.H;
  for(const v of vals) for(const e of axis === 'x' ? [0, W] : [0, H]){ const d = e - v; if(Math.abs(d) < bd){ bd = Math.abs(d); best = d; } }
  return bd <= th ? best : 0;
}
// v0.10.01 : aimant des piques. Une rangée posée, déplacée ou étirée à 8 px (du monde) ou moins d'un bord de plateforme
// ou de mur s'y colle : sur le dessus pour les piques normales, dessous pour celles du plafond (down), sur la face pour
// celles de côté. Elle reste dans la largeur du support (blocs alignés qui se touchent = un seul support) quand elle y
// tient. Renvoie {gx, gy} (décalage pour coller), {cx, cy} (pour rester dans la largeur), lo / hi (bornes du support).
// Alt pendant le geste : pas d'aimant.
const STICK = 8;
function stickHosts(skip){
  const out = [];
  for(const l of ['platforms', 'walls']) (room()[l] || []).forEach((o, i) => { const ref = {l, i}; if(skip && skip(ref)) return; const b = ED.box(ref); if(b) out.push(Object.assign(b, {ref})); });
  return out;
}
function spikeStick(o, skip, force){
  if(!o || o.lava || (altFree() && !force)) return null;
  const hosts = stickHosts(skip), side = !!o.side, len = side ? (o.h || 20) : (o.w || 20), p0 = side ? o.y : o.x, q0 = side ? o.x : o.y;
  // pour un bloc : la face à coller (q) et l'étendue le long de cette face (a..b)
  const face = b => side ? {q:o.side === 'left' ? b.x : b.x + b.w, a:b.y, b:b.y + b.h} : {q:o.down ? b.y + b.h : b.y, a:b.x, b:b.x + b.w};
  let best = null;
  for(const hb of hosts){
    const f = face(hb), over = Math.min(p0 + len, f.b) - Math.max(p0, f.a), gap = f.q - q0;
    if(over <= 0 || Math.abs(gap) > STICK) continue;
    if(!best || Math.abs(gap) < best.d || (Math.abs(gap) === best.d && over > best.over)) best = {d:Math.abs(gap), over, gap, f, ref:hb.ref};
  }
  if(!best) return null;
  // les blocs qui prolongent la même face (même hauteur, bords qui se touchent) agrandissent le support
  let lo = best.f.a, hi = best.f.b, grew = true;
  while(grew){ grew = false; for(const hb of hosts){ const f = face(hb); if(f.q === best.f.q && f.a <= hi && f.b >= lo && (f.a < lo || f.b > hi)){ lo = Math.min(lo, f.a); hi = Math.max(hi, f.b); grew = true; } } }
  const c = len <= hi - lo ? Math.max(lo, Math.min(hi - len, p0)) - p0 : 0;
  return side ? {gx:best.gap, gy:0, cx:0, cy:c, lo, hi, ref:best.ref} : {gx:0, gy:best.gap, cx:c, cy:0, lo, hi, ref:best.ref};
}
// applique l'aimant à un objet pique (placement) : collé et gardé dans la largeur
function stickSpike(o, skip){ const s = spikeStick(o, skip); if(s){ o.x += s.gx + s.cx; o.y += s.gy + s.cy; } return o; }
// les piques collées à un bloc (face exacte, milieu sur le bloc) : elles suivent le bloc qu'on déplace
function spikesOn(ref){
  const b = ED.box(ref), r = room(), out = [];
  if(!b) return out;
  (r.spikes || []).forEach((s, i) => {
    if(s.lava) return;
    let ok;
    if(s.side){ const m = s.y + (s.h || 20) / 2; ok = m > b.y && m < b.y + b.h && s.x === (s.side === 'left' ? b.x : b.x + b.w); }
    else { const m = s.x + (s.w || 20) / 2; ok = m > b.x && m < b.x + b.w && s.y === (s.down ? b.y + b.h : b.y); }
    if(ok) out.push({l:'spikes', i});
  });
  return out;
}
V.spikeStick = spikeStick; V.spikesOn = spikesOn;

// ---------------------------------------------------------------- recherche sous le curseur
const PRIO = ['start', 'door', 'keySpot', 'coins', 'powerUps', 'targets', 'plates', 'enemies', 'bats', 'turrets', 'npcs', 'signs', 'checkpoints', 'flips', 'springs', 'spikes', 'pours', 'boss', 'walls', 'platforms', 'lava'];
V.hit = (wx, wy, pad = 3 / ED.cam.z) => {
  const r = room();
  for(const l of PRIO){
    if(ED.UNIQUES.includes(l)){ if(r[l]){ const b = ED.box({l}); if(b && wx >= b.x - pad && wx <= b.x + b.w + pad && wy >= b.y - pad && wy <= b.y + b.h + pad) return {l}; } continue; }
    const a = r[l] || [];
    for(let i = a.length - 1; i >= 0; i--){
      const b = ED.box({l, i});
      if(b && wx >= b.x - pad && wx <= b.x + b.w + pad && wy >= b.y - pad && wy <= b.y + b.h + pad) return {l, i};
    }
  }
  return null;
};

// poignées de l'élément sélectionné (un seul) : redimensionnement + poignées propres (trajets, course, amplitudes)
function handles(){
  if(ED.sel.length !== 1) return [];
  const ref = ED.sel[0], o = ED.get(ref), b = ED.box(ref);
  if(!o || !b) return [];
  const out = [], rz = ED.resizable(ref);
  if(rz){
    const xs = {l:b.x, c:b.x + b.w / 2, r:b.x + b.w}, ys = {t:b.y, m:b.y + b.h / 2, b:b.y + b.h};
    const add = (id, x, y) => out.push({id, x, y});
    if(rz === 'wh'){ add('tl', xs.l, ys.t); add('tc', xs.c, ys.t); add('tr', xs.r, ys.t); add('ml', xs.l, ys.m); add('mr', xs.r, ys.m); add('bl', xs.l, ys.b); add('bc', xs.c, ys.b); add('br', xs.r, ys.b); }
    if(rz === 'w'){ add('ml', xs.l, ys.m); add('mr', xs.r, ys.m); }
    if(rz === 'h'){ add('tc', xs.c, ys.t); add('bc', xs.c, ys.b); }
  }
  if(ref.l === 'platforms' && o.move){
    const m = o.move, h = b.h;
    if(m.axis === 'x'){ out.push({id:'mmin', x:m.min, y:o.y + h / 2, kind:'rail'}); out.push({id:'mmax', x:m.max + o.w, y:o.y + h / 2, kind:'rail'}); }
    else { out.push({id:'mmin', x:o.x + o.w / 2, y:m.min, kind:'rail'}); out.push({id:'mmax', x:o.x + o.w / 2, y:m.max + h, kind:'rail'}); }
  }
  if(ref.l === 'enemies'){
    const p = room().platforms[o.on];
    if(p){ const y = b.y + b.h / 2; out.push({id:'efrom', x:p.x + o.from, y, kind:'run'}); out.push({id:'eto', x:p.x + Math.min(o.to, p.w), y, kind:'run'}); }
  }
  if(ref.l === 'bats'){ const cx = o.x + ED.S.bat.w / 2, cy = o.y + ED.S.bat.h / 2; out.push({id:'bax', x:cx + o.ax, y:cy, kind:'bat'}); out.push({id:'bay', x:cx, y:cy - o.ay, kind:'bat'}); }
  return out;
}
function handleAt(sx, sy){
  for(const h of handles()){ const [hx, hy] = toS(h.x, h.y); if(Math.abs(hx - sx) <= 6 && Math.abs(hy - sy) <= 6) return h; }
  return null;
}

// ---------------------------------------------------------------- dessin du calque
function rectS(b){ const [x, y] = toS(b.x, b.y); return [x, y, b.w * ED.cam.z, b.h * ED.cam.z]; }
function draw(){
  V.dirty = false;
  const z = ED.cam.z;
  g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  g.clearRect(0, 0, V.w, V.h);
  if(!ED.doc) return;
  const r = room(), W = r.width || ED.W, H = r.height || ED.H;
  const [rx, ry, rw, rh] = rectS({x:0, y:0, w:W, h:H});
  // hors de la salle : voilé
  g.fillStyle = 'rgba(11,7,22,0.62)';
  g.beginPath(); g.rect(0, 0, V.w, V.h); g.rect(rx, ry, rw, rh); g.fill('evenodd');
  // grille
  const s = ED.grid || 20, step = s * z >= 7 ? s : s * z * 5 >= 7 ? s * 5 : 0;
  if(step && ED.grid){
    g.lineWidth = 1; g.beginPath();
    const [x0] = toW(0, 0), [x1] = toW(V.w, 0), [, y0] = toW(0, 0), [, y1] = toW(0, V.h);
    for(let x = Math.max(0, Math.ceil(x0 / step) * step); x <= Math.min(W, x1); x += step){ const sx = Math.round(toS(x, 0)[0]) + 0.5; g.moveTo(sx, Math.max(ry, 0)); g.lineTo(sx, Math.min(ry + rh, V.h)); }
    for(let y = Math.max(0, Math.ceil(y0 / step) * step); y <= Math.min(H, y1); y += step){ const sy = Math.round(toS(0, y)[1]) + 0.5; g.moveTo(Math.max(rx, 0), sy); g.lineTo(Math.min(rx + rw, V.w), sy); }
    g.strokeStyle = COL.grid; g.stroke();
    // l'écran du jeu (640 × 360) : repères tous les 640 / 360 px
    g.beginPath();
    for(let x = 640; x < W; x += 640){ const sx = Math.round(toS(x, 0)[0]) + 0.5; g.moveTo(sx, ry); g.lineTo(sx, ry + rh); }
    for(let y = H - 360; y > 0; y -= 360){ const sy = Math.round(toS(0, y)[1]) + 0.5; g.moveTo(rx, sy); g.lineTo(rx + rw, sy); }
    g.strokeStyle = COL.grid2; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
  }
  g.strokeStyle = COL.room; g.lineWidth = 1; g.strokeRect(Math.round(rx) + 0.5, Math.round(ry) + 0.5, Math.round(rw), Math.round(rh));

  // trajets des plateformes mobiles
  (r.platforms || []).forEach((p, i) => {
    if(!p.move) return;
    const h = p.h || ED.S.platformH, m = p.move, sel = ED.isSel({l:'platforms', i});
    g.save(); g.setLineDash([4, 4]); g.strokeStyle = COL.rail; g.globalAlpha = sel ? 1 : 0.55; g.lineWidth = 1;
    for(const v of [m.min, m.max]){ const b = m.axis === 'x' ? {x:v, y:p.y, w:p.w, h} : {x:p.x, y:v, w:p.w, h}; g.strokeRect(...rectS(b)); }
    const a = m.axis === 'x' ? [toS(m.min + p.w / 2, p.y + h / 2), toS(m.max + p.w / 2, p.y + h / 2)] : [toS(p.x + p.w / 2, m.min + h / 2), toS(p.x + p.w / 2, m.max + h / 2)];
    g.setLineDash([]); g.beginPath(); g.moveTo(...a[0]); g.lineTo(...a[1]); g.stroke(); g.restore();
  });
  // chauves-souris : leur huit (x0 + sin t · ax, y0 + sin 2t · ay)
  (r.bats || []).forEach((b, i) => {
    const sel = ED.isSel({l:'bats', i}), cx = b.x + ED.S.bat.w / 2, cy = b.y + ED.S.bat.h / 2;
    g.save(); g.strokeStyle = COL.bat; g.globalAlpha = sel ? 1 : 0.5; g.setLineDash([3, 4]); g.beginPath();
    for(let k = 0; k <= 64; k++){ const t = k / 64 * Math.PI * 2; const [x, y] = toS(cx + Math.sin(t) * b.ax, cy + Math.sin(2 * t) * b.ay); k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.restore();
  });
  // ennemis : course et lien vers leur plateforme (numéro affiché)
  (r.enemies || []).forEach((e, i) => {
    const p = r.platforms[e.on], b = ED.box({l:'enemies', i}), sel = ED.isSel({l:'enemies', i}) || ED.isSel({l:'platforms', i:e.on});
    const [ex, ey] = toS(b.x + b.w / 2, b.y + b.h / 2);
    if(!p){ g.fillStyle = COL.err; g.font = '600 12px ' + getComputedStyle(document.body).fontFamily; g.fillText('on ' + e.on + ' ?', ex + 10, ey - 8); return; }
    const ph = p.h || ED.S.platformH, yRun = e.ceil ? p.y + ph + 2 : p.y - 2;
    const [a] = toS(p.x + e.from, yRun), [bb, yy] = toS(p.x + Math.min(e.to, p.w), yRun);
    g.save(); g.globalAlpha = sel ? 1 : 0.6; g.strokeStyle = COL.link; g.lineWidth = 2;
    g.beginPath(); g.moveTo(a, yy); g.lineTo(bb, yy); g.stroke();
    const [px, py] = toS(p.x + p.w / 2, p.y + ph / 2);
    g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(ex, ey); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
    if(sel || z >= 0.6){
      const t = '#' + e.on; g.font = '600 11px ' + getComputedStyle(document.body).fontFamily;
      const tw = g.measureText(t).width + 6; g.fillStyle = '#0b0716'; g.fillRect(px - tw / 2, py - 7, tw, 14); g.fillStyle = COL.link; g.textAlign = 'center'; g.fillText(t, px, py + 4); g.textAlign = 'left';
    }
    g.restore();
  });
  // tourelles : direction
  (r.turrets || []).forEach(t => {
    const cx = t.x + 12, cy = t.y + 12, d = {left:[-1, 0], right:[1, 0], down:[0, 1]}[t.dir];
    const [sx, sy] = toS(cx, cy);
    g.save(); g.strokeStyle = COL.err; g.globalAlpha = 0.75; g.lineWidth = 1.5;
    if(d){ g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + d[0] * 28, sy + d[1] * 28); g.stroke(); }
    else { g.beginPath(); g.arc(sx, sy, 22, 0, Math.PI * 2); g.setLineDash([2, 3]); g.stroke(); }
    g.restore();
  });
  // lave montante, barrière, arène du boss
  if(r.lava){ const [, y] = toS(0, r.lava.start); g.save(); g.strokeStyle = COL.lava; g.lineWidth = 2; g.setLineDash([10, 5]); g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + rw, y); g.stroke(); g.fillStyle = COL.lava; g.font = '600 12px ' + getComputedStyle(document.body).fontFamily; g.fillText('lave : départ y ' + r.lava.start + ', ' + r.lava.speed + ' px/image', rx + 6, y - 6); g.restore(); }
  if(r.barrierY !== undefined){ const [, y] = toS(0, r.barrierY); g.save(); g.strokeStyle = '#ff7ae0'; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + rw, y); g.stroke(); g.restore(); }
  if(r.boss && [r.boss.minX, r.boss.maxX, r.boss.minY, r.boss.maxY].every(v => typeof v === 'number')){ g.save(); g.strokeStyle = '#ff7ae0'; g.setLineDash([8, 4]); g.strokeRect(...rectS({x:r.boss.minX, y:r.boss.minY, w:r.boss.maxX - r.boss.minX, h:r.boss.maxY - r.boss.minY})); g.restore(); }
  // tête en bas : ce qui sert à l'envers
  if(ED.upside){
    g.save(); g.strokeStyle = '#ff7ae0'; g.lineWidth = 2;
    for(const ref of ED.all()){ const o = ED.get(ref); if(!o || !(o.ceil || (ref.l === 'flips'))) continue; g.strokeRect(...rectS(ED.box(ref))); }
    g.restore();
  }
  drawMech(r);
  // index des plateformes (utile pour les liens)
  if(z >= 0.45) (r.platforms || []).forEach((p, i) => {
    const [x, y] = toS(p.x, p.y); g.font = '11px Consolas, monospace'; g.fillStyle = 'rgba(11,7,22,0.75)';
    const t = String(i), tw = g.measureText(t).width + 4; g.fillRect(x + 1, y + 1, tw, 12); g.fillStyle = '#c9bfd4'; g.fillText(t, x + 3, y + 11);
  });
  // survol, sélection, poignées
  if(V.hover && !ED.isSel(V.hover) && ED.get(V.hover)){ g.strokeStyle = COL.hov; g.lineWidth = 1; g.strokeRect(...rectS(ED.box(V.hover)).map((v, k) => k < 2 ? Math.round(v) + 0.5 : Math.round(v))); }
  for(const ref of ED.sel){ const b = ED.box(ref); if(!b) continue; g.strokeStyle = COL.sel; g.lineWidth = 1.5; const [x, y, w, h] = rectS(b); g.strokeRect(x - 1, y - 1, w + 2, h + 2); }
  for(const h of handles()){
    const [x, y] = toS(h.x, h.y);
    g.fillStyle = h.kind === 'rail' ? COL.rail : h.kind === 'run' ? COL.link : h.kind === 'bat' ? COL.bat : '#f3ead6';
    g.strokeStyle = '#0b0716'; g.lineWidth = 1;
    if(h.kind){ g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else { g.fillRect(x - 4, y - 4, 8, 8); g.strokeRect(x - 4.5, y - 4.5, 9, 9); }
  }
  // rectangle de sélection, fantôme du placement
  const d = V.drag;
  if(d && d.kind === 'marquee'){ g.strokeStyle = COL.hov; g.setLineDash([4, 3]); g.strokeRect(...rectS(normRect(d.x0, d.y0, d.x1, d.y1))); g.setLineDash([]); }
  if(d && d.kind === 'draw'){ g.fillStyle = 'rgba(255,213,74,0.18)'; g.strokeStyle = COL.sel; const b = drawRect(d); g.fillRect(...rectS(b)); g.strokeRect(...rectS(b)); label(b.w + ' × ' + b.h, b); }
  if(!d && ED.tool === 'place' && ED.tpl && ED.mouse.in){
    const bs = ghostBoxes(); g.save(); g.globalAlpha = 0.8; g.strokeStyle = COL.sel; g.setLineDash([3, 3]); for(const b of bs) g.strokeRect(...rectS(b)); g.restore();
  }
  if(d && d.kind === 'resize' && ED.sel[0]){ const b = ED.box(ED.sel[0]); if(b) label(b.w + ' × ' + b.h, b); }
  if(d && d.kind === 'move' && ED.sel[0]){ const o = ED.get(ED.sel[0]); if(o && o.x !== undefined) label('x ' + o.x + ' · y ' + o.y, ED.box(ED.sel[0])); }
}
// v64 : mécanismes. Un interrupteur est relié par un trait de la couleur de son lien à ce qu'il ouvre (comme les losanges
// du jeu) ; contrepoids : la corde, les poulies et la course de chaque plateforme ; pont-levis : le tablier baissé (le moteur
// le dessine relevé, son état de départ) ; mâchicoulis : la colonne de la coulée et l'endroit où elle touche le sol.
function drawMech(r){
  const font = '600 11px ' + getComputedStyle(document.body).fontFamily;
  const center = ref => { const b = ED.box(ref); return toS(b.x + b.w / 2, b.y + b.h / 2); };
  const tag = (t, x, y, col) => { g.font = font; const tw = g.measureText(t).width + 8; g.fillStyle = '#0b0716'; g.fillRect(x - tw / 2, y - 8, tw, 15); g.fillStyle = col; g.textAlign = 'center'; g.fillText(t, x, y + 3); g.textAlign = 'left'; };
  const links = ED.links();
  for(const [k, L] of Object.entries(links)){
    const col = ED.linkCol(k), hot = [...L.sw, ...L.rc].some(ref => ED.isSel(ref));
    g.save(); g.strokeStyle = col; g.globalAlpha = hot ? 1 : 0.55; g.lineWidth = hot ? 2 : 1.2; g.setLineDash([6, 4]);
    for(const a of L.sw) for(const b of L.rc){ const [x0, y0] = center(a), [x1, y1] = center(b); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    g.setLineDash([]); g.globalAlpha = 1;
    for(const ref of [...L.sw, ...L.rc]){ const b = ED.box(ref); const [x, y] = toS(b.x + b.w / 2, b.y); tag(k, x, y - 10, col); }
    g.restore();
  }
  // contrepoids
  const pul = {};
  (r.platforms || []).forEach((p, i) => { if(p.pulley) (pul[p.pulley] = pul[p.pulley] || []).push(i); });
  for(const [k, ids] of Object.entries(pul)){
    const ps = ids.map(i => r.platforms[i]), sel = ids.some(i => ED.isSel({l:'platforms', i}));
    const a = ps[0], b = ps[1], drop = (a.drop || (b && b.drop) || 90);
    g.save(); g.globalAlpha = sel ? 1 : 0.6;
    if(b){
      const top = a.top !== undefined ? a.top : b.top !== undefined ? b.top : Math.min(a.y, b.y) - drop - 40;
      const ax = a.x + a.w / 2, bx = b.x + b.w / 2;
      g.strokeStyle = '#d2a66a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...toS(ax, a.y)); g.lineTo(...toS(ax, top)); g.lineTo(...toS(bx, top)); g.lineTo(...toS(bx, b.y)); g.stroke();
      for(const x of [ax, bx]){ const [sx, sy] = toS(x, top); g.fillStyle = '#4a4d6a'; g.beginPath(); g.arc(sx, sy, Math.max(3, 9 * ED.cam.z), 0, Math.PI * 2); g.fill(); }
      // la course : jusqu'où chaque plateforme peut descendre (et l'autre monter)
      g.strokeStyle = COL.rail; g.setLineDash([3, 3]); g.lineWidth = 1;
      for(const p of [a, b]){ const h = p.h || ED.S.platformH; g.strokeRect(...rectS({x:p.x, y:p.y - drop, w:p.w, h:drop * 2 + h})); }
      g.setLineDash([]);
      tag('contrepoids « ' + k + ' »', ...toS((ax + bx) / 2, top), '#d2a66a');
    } else { const [x, y] = toS(a.x + a.w / 2, a.y); tag('« ' + k + ' » seule', x, y - 12, COL.err); }
    g.restore();
  }
  // ponts-levis : le tablier baissé, en pointillés
  (r.platforms || []).forEach((p, i) => {
    if(!p.bridge) return;
    const h = p.h || ED.S.platformH, sel = ED.isSel({l:'platforms', i});
    g.save(); g.globalAlpha = sel ? 1 : 0.7; g.strokeStyle = p.link ? ED.linkCol(p.link) : COL.err; g.setLineDash([4, 3]); g.lineWidth = 1.2;
    g.strokeRect(...rectS({x:p.x, y:p.y, w:p.w, h}));
    const hx = p.bridge === 'right' ? p.x + p.w : p.x, [sx, sy] = toS(hx, p.y);
    g.setLineDash([]); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(sx, sy, 3.5, 0, Math.PI * 2); g.fill();
    g.restore();
  });
  // mâchicoulis
  (r.pours || []).forEach((o, i) => {
    const w = o.w || 26, sel = ED.isSel({l:'pours', i});
    g.save(); g.globalAlpha = sel ? 0.9 : 0.45; g.strokeStyle = COL.lava; g.setLineDash([2, 3]);
    g.strokeRect(...rectS({x:o.x + 4, y:o.y, w:w - 8, h:o.h || 0}));
    g.setLineDash([]); g.lineWidth = 2; const [x0, y0] = toS(o.x - 4, o.y + (o.h || 0)), [x1] = toS(o.x + w + 4, 0);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
    g.restore();
  });
}
function label(t, b){
  const [x, y] = toS(b.x, b.y);
  g.font = '12px Consolas, monospace'; const tw = g.measureText(t).width + 8;
  g.fillStyle = '#0b0716'; g.fillRect(x, y - 18, tw, 16); g.fillStyle = '#ffd54a'; g.fillText(t, x + 4, y - 6);
}
const normRect = (x0, y0, x1, y1) => ({x:Math.min(x0, x1), y:Math.min(y0, y1), w:Math.abs(x1 - x0), h:Math.abs(y1 - y0)});
// une seule boucle d'animation pour l'éditeur : le calque, et l'envoi de la salle au moteur (au plus une fois par image)
function loop(){
  if(ED.roomQ){ ED.roomQ = false; ED.flushRoom && ED.flushRoom(); }
  if(V.dirty) draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
V.redraw = () => { V.dirty = true; };

// ---------------------------------------------------------------- placement
// où se pose un élément ponctuel sous le curseur : son point d'ancrage (centre, pieds, coin) suit la grille
// v64 : la surface (dessus d'un sol, ou dessous d'un plafond) la plus proche d'un point, dans les 24 px
function surfaceNear(x0, x1, y, ceil){
  const r = room(); let best = null, bd = 25;
  const look = (b) => { if(b.x >= x1 || b.x + b.w <= x0) return; const s = ceil ? b.y + b.h : b.y, d = Math.abs(s - y); if(d < bd){ bd = d; best = s; } };
  (r.platforms || []).forEach(p => { if(!p.move && !p.fall && !p.bridge && !p.pulley) look({x:p.x, y:p.y, w:p.w, h:p.h || ED.S.platformH}); });
  (r.walls || []).forEach(w => { if(!w.herse) look(w); });
  return best;
}
// le premier sol sous un point (pour la coulée d'un mâchicoulis)
function floorBelow(x0, x1, y){
  const r = room(); let best = null;
  const look = b => { if(b.x >= x1 || b.x + b.w <= x0 || b.y < y + 10) return; if(best === null || b.y < best) best = b.y; };
  (r.platforms || []).forEach(p => { if(!p.move && !p.fall && !p.bridge) look({x:p.x, y:p.y, w:p.w}); });
  (r.walls || []).forEach(w => { if(!w.herse) look(w); });
  (r.spikes || []).forEach(s => { if(s.lava) look({x:s.x, y:s.y, w:s.w || 20}); });
  return best;
}
function anchorPos(tpl, wx, wy){
  const S = ED.S, l = tpl.l, o = tpl.o;
  if(l === 'targets') return {x:V.snap(wx), y:V.snap(wy)};
  if(l === 'plates'){ const w = o.w || 40, x = V.snap(wx - w / 2), sy = surfaceNear(x, x + w, wy, !!o.ceil); return {x, y:sy !== null && !altFree() ? sy : V.snap(wy)}; }
  if(l === 'pours'){ const w = o.w || 26, x = V.snap(wx - w / 2), y = V.snap(wy); return {x, y}; }
  const size = {powerUps:S.powerUp, turrets:S.turret, bats:S.bat, start:S.player, door:S.door, boss:{w:o.w || 40, h:o.h || 40}}[l];
  if(l === 'coins' || l === 'keySpot' || (l === 'flips' && !o.w)) return {x:V.snap(wx), y:V.snap(wy)};
  if(['signs', 'checkpoints', 'npcs', 'springs'].includes(l)) return {x:V.snap(wx - 10), y:V.snap(wy)};
  if(size) return {x:V.snap(wx - size.w / 2), y:V.snap(wy - size.h / 2)};
  return {x:V.snap(wx), y:V.snap(wy)};
}
function ghostBoxes(){
  const t = ED.tpl;
  if(t.multi) return makeMulti(t, ED.mouse.wx, ED.mouse.wy).map(([l, o]) => boxOfTemplate({l}, o)).filter(Boolean);
  if(t.l === 'pours'){ const o = pourAt(t, ED.mouse.wx, ED.mouse.wy); return [boxOfTemplate(t, o)]; }
  const b = ghostBox(); return b ? [b] : [];
}
// mâchicoulis : la coulée va jusqu'au premier sol sous le bec (sinon la longueur du modèle)
function pourAt(t, wx, wy){
  const p = anchorPos(t, wx, wy), w = t.o.w || 26, f = floorBelow(p.x, p.x + w, p.y);
  return Object.assign(ED.clone(t.o), p, {h:f !== null ? f - p.y : (t.o.h || 200)});
}
// les modèles « paire » (palette Mécanismes) : les éléments posés d'un coup, avec un nom nouveau
function makeMulti(t, wx, wy){
  const x = V.snap(wx), y0 = V.snap(wy), o = t.o;
  if(t.multi === 'pulley'){
    const n = ED.freePulley(), w = o.w || 60;
    return [['platforms', {x, y:y0, w, pulley:n, drop:o.drop || 90}], ['platforms', {x:x + w + 80, y:y0, w, pulley:n}]];
  }
  if(t.multi === 'herse'){
    const n = ED.freeLink(), s = surfaceNear(x - 20, x + 20, wy, false), y = s !== null && !altFree() ? s : y0;
    return [['plates', {x:x - 20, y, w:40, link:n}], ['walls', {x:x + 100, y:y - (o.h || 100), w:o.w || 20, h:o.h || 100, herse:n}]];
  }
  if(t.multi === 'bridge'){
    const n = ED.freeLink(), w = o.w || 100;
    return [['platforms', {x, y:y0, w, bridge:'left', link:n}], ['targets', {x:x + w + 60, y:y0 - 50, link:n}]];
  }
  return [];
}
function ghostBox(){
  const t = ED.tpl, [wx, wy] = [ED.mouse.wx, ED.mouse.wy];
  if(t.l === 'enemies'){ const i = ED.platformAt(wx, wy, !!t.o.ceil); if(i < 0) return null; const p = room().platforms[i]; return {x:V.snap(wx - 12), y:t.o.ceil ? p.y + (p.h || ED.S.platformH) : p.y - ED.S.enemy.h, w:ED.S.enemy.w, h:ED.S.enemy.h}; }
  if(t.rect){ const p = {x:V.snap(wx), y:V.snap(wy)}; return previewRect(t, p.x, p.y, t.o.w || 20, t.o.h || 20); }
  const p = anchorPos(t, wx, wy);
  const o = Object.assign(ED.clone(t.o), p);
  return boxOfTemplate(t, o);
}
function previewRect(t, x, y, w, h){
  const o = Object.assign(ED.clone(t.o), {x, y}); if('w' in t.o || t.l !== 'spikes' || !o.side) o.w = w; if('h' in t.o) o.h = h;
  if(t.l === 'spikes') stickSpike(o);   // le fantôme montre déjà où l'aimant collera la rangée
  return boxOfTemplate(t, o);
}
// la boîte qu'aurait un élément modèle (sans l'ajouter à la salle)
function boxOfTemplate(t, o){
  const r = room();
  if(ED.UNIQUES.includes(t.l)){ const keep = r[t.l]; r[t.l] = t.l === 'lava' ? Object.assign({}, o, {start:o.y}) : o; const b = ED.box({l:t.l}); if(keep === undefined) delete r[t.l]; else r[t.l] = keep; return b; }
  const a = r[t.l] || [], had = Array.isArray(r[t.l]);
  if(!had) r[t.l] = a;
  a.push(t.l === 'coins' ? [o.x, o.y] : o);
  const b = ED.box({l:t.l, i:a.length - 1});
  a.pop(); if(!had) delete r[t.l];
  return b;
}
// rectangle tracé à la souris (plateformes, murs, piques, rideaux, lave) : selon le genre, w et/ou h suivent le geste
function drawRect(d){
  const t = d.tpl;
  if(t.l === 'spikes' && !t.o.lava) return boxOfTemplate(t, spikeOfDraw(d));   // piques : la boîte après l'aimant
  return drawRect0(d);
}
// la rangée de piques tracée (côté : la hauteur suit le geste ; sinon la largeur), collée par l'aimant
function spikeOfDraw(d){
  const t = d.tpl, b = drawRect0(d), o = ED.clone(t.o);
  if(o.side){ o.x = d.x0; o.y = b.y; o.h = b.h; }
  else { o.x = b.x; o.y = d.y0; o.w = b.w; }
  return stickSpike(o);
}
function drawRect0(d){
  const t = d.tpl, x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1);
  const g0 = ED.grid || 1, small = (x1 - x0 < 2 && y1 - y0 < 2);
  let w = Math.max(g0, x1 - x0), h = Math.max(g0, y1 - y0);
  if(small){ w = t.o.w || 40; h = t.o.h || 20; }
  if(t.l === 'spikes' && t.o.side) return {x:t.o.side === 'left' ? d.x0 - 12 : d.x0, y:y0, w:12, h:small ? (t.o.h || 60) : h};
  if(t.l === 'spikes' && !t.o.lava) return {x:x0, y:t.o.down ? d.y0 : d.y0 - 12, w, h:12};
  if(t.l === 'platforms' && !('h' in t.o) && !small && y1 - y0 < 8) return {x:x0, y:y0, w, h:t.o.fall ? ED.S.fallH : ED.S.platformH};
  return {x:x0, y:y0, w, h};
}
function commitDraw(d){
  const t = d.tpl, b = drawRect(d);
  let o = ED.clone(t.o);
  if(t.l === 'spikes' && !o.lava) o = spikeOfDraw(d);
  else {
    o.x = b.x; o.y = b.y; o.w = b.w;
    if(!(t.l === 'platforms' && !('h' in t.o) && b.h === (o.fall ? ED.S.fallH : ED.S.platformH))) o.h = b.h;
  }
  if(o.move){ const v = o.move.axis === 'x' ? o.x : o.y; o.move.min = v; o.move.max = v + (o.move.axis === 'x' ? 120 : 100); }
  if(t.fill) t.fill(o);
  addItem(t.l, ordered(o, t.o));
}
// garde l'ordre des clés du modèle (x, y, w, h d'abord)
function ordered(o, model){
  const keys = ['x', 'y', 'w', 'h', ...Object.keys(model).filter(k => !['x', 'y', 'w', 'h'].includes(k))];
  const out = {}; for(const k of keys) if(k in o) out[k] = o[k]; for(const k of Object.keys(o)) if(!(k in out)) out[k] = o[k];
  return out;
}
function addItem(l, o){
  if(ED.UNIQUES.includes(l)){
    if(l === 'keySpot'){ ED.setRoomKey('finale', true); }
    if(l === 'lava'){ ED.setRoomKey('lava', {start:o.y, speed:o.speed, min:o.min, delay:o.delay}); ED.sel = [{l}]; return; }
    ED.setRoomKey(l, o); ED.sel = [{l}]; return;
  }
  const a = ED.list(l);
  a.push(o); ED.sel = [{l, i:a.length - 1}];
}
function placeAt(wx, wy){
  const t = ED.tpl;
  if(t.multi){
    const sel = [];
    for(const [l, o] of makeMulti(t, wx, wy)){ addItem(l, o); sel.push(ED.sel[0]); }
    ED.sel = sel;
    return sel.length > 0;
  }
  if(t.l === 'pours'){ addItem('pours', ordered(pourAt(t, wx, wy), t.o)); return true; }
  if(t.l === 'enemies'){
    const i = ED.platformAt(wx, wy, !!t.o.ceil);
    if(i < 0){ ED.toast('Un ennemi se pose sur une plateforme fixe : vise le dessus (ou le dessous, pour « plafond »).', true); return false; }
    const p = room().platforms[i];
    const from = Math.max(0, Math.min(p.w - ED.S.enemy.w, V.snap(wx - p.x - ED.S.enemy.w / 2)));
    // la course garde la longueur du modèle (au moins deux largeurs d'ennemi), sans dépasser la plateforme
    const span = Math.max(ED.S.enemy.w * 2, (t.o.to || 120) - (t.o.from || 0));
    const o = ordered(Object.assign(ED.clone(t.o), {on:i, from, to:Math.min(p.w, from + span)}), {on:0, from:0, to:0, speed:0});
    addItem('enemies', o);
    return true;
  }
  const p = anchorPos(t, wx, wy);
  if(t.l === 'coins'){ addItem('coins', [p.x, p.y]); return true; }
  if(t.l === 'lava'){ addItem('lava', Object.assign(ED.clone(t.o), {y:p.y})); return true; }
  const o = Object.assign(ED.clone(t.o), p);
  if(t.fill) t.fill(o);
  addItem(t.l, ordered(o, t.o));
  return true;
}

// ---------------------------------------------------------------- déplacer un élément (gardé de sa forme d'origine)
function moveTo(ref, orig, dx, dy){
  const o = ED.get(ref), r = room();
  if(!o) return;
  if(ref.l === 'coins'){ o[0] = orig[0] + dx; o[1] = orig[1] + dy; return; }
  if(ref.l === 'lava'){ o.start = orig.start + dy; return; }
  if(ref.l === 'enemies'){
    // l'ennemi glisse sur sa plateforme, ou passe sur une autre s'il est lâché dessus
    const b0 = orig.box, nx = b0.x + dx, ny = b0.y + dy;
    const i = ED.platformAt(nx + b0.w / 2, orig.ceil ? ny : ny + b0.h, !!orig.ceil);
    if(i < 0) return;
    const p = r.platforms[i], span = Math.max(ED.S.enemy.w, orig.to - orig.from);
    o.on = i; o.from = Math.max(0, Math.min(p.w - ED.S.enemy.w, Math.round(nx - p.x)));
    o.to = Math.min(p.w, o.from + span);
    return;
  }
  o.x = orig.x + dx; o.y = orig.y + dy;
  if(typeof orig.top === 'number') o.top = orig.top + dy;   // poulies d'un contrepoids
  if(o.move && orig.move){ const d = o.move.axis === 'x' ? dx : dy; o.move.min = orig.move.min + d; o.move.max = orig.move.max + d; }
  if(ref.l === 'boss' && orig.minX !== undefined){ o.minX = orig.minX + dx; o.maxX = orig.maxX + dx; o.minY = orig.minY + dy; o.maxY = orig.maxY + dy; }
}
function posOf(ref, orig){ return ref.l === 'coins' ? {x:orig[0], y:orig[1]} : ref.l === 'lava' ? {x:0, y:orig.start} : ref.l === 'enemies' ? {x:orig.box.x, y:orig.box.y} : {x:orig.x, y:orig.y}; }

// ---------------------------------------------------------------- souris
const ptr = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', ev => {
  if(!ED.doc) return;
  cv.focus({preventScroll:true});
  const [sx, sy] = ptr(ev), [wx, wy] = toW(sx, sy);
  V.alt = ev.altKey;
  try{ cv.setPointerCapture(ev.pointerId); }catch(e){}
  if(ev.button === 1 || (ev.button === 0 && V.space)){ V.drag = {kind:'pan', sx, sy, cx:ED.cam.x, cy:ED.cam.y}; cv.classList.add('tient'); ev.preventDefault(); return; }
  const before = ED.snap();
  if(ev.button === 2 || (ev.button === 0 && ED.tool === 'erase')){ V.drag = {kind:'erase', before, n:0}; eraseAt(wx, wy); return; }
  if(ev.button !== 0) return;
  if(ED.tool === 'pick'){ const h = V.hit(wx, wy); if(h) ED.pickFrom(h); return; }
  if(ED.tool === 'place' && ED.tpl){
    if(ED.tpl.rect){ V.drag = {kind:'draw', tpl:ED.tpl, before, x0:V.snap(wx), y0:V.snap(wy), x1:V.snap(wx), y1:V.snap(wy)}; V.dirty = true; return; }
    if(placeAt(wx, wy)){ ED.changed(); startMove(sx, sy, wx, wy, before); }   // posé : on peut le glisser avant de lâcher
    else V.drag = null;
    return;
  }
  // sélection
  const h = handleAt(sx, sy);
  if(h){ const ref = ED.sel[0]; V.drag = {kind:'resize', h, ref, orig:ED.clone(ED.get(ref)), box:ED.box(ref), before, wx, wy}; return; }
  const hit = V.hit(wx, wy);
  if(hit){
    if(ev.shiftKey){ ED.sel = ED.isSel(hit) ? ED.sel.filter(s => !ED.same(s, hit)) : [...ED.sel, hit]; ED.selChanged(); return; }
    if(!ED.isSel(hit)){ ED.sel = [hit]; ED.selChanged(); }
    startMove(sx, sy, wx, wy, before, hit);
    return;
  }
  if(!ev.shiftKey && ED.sel.length){ ED.sel = []; ED.selChanged(); }
  V.drag = {kind:'marquee', x0:wx, y0:wy, x1:wx, y1:wy, add:ev.shiftKey, base:[...ED.sel]};
});
function startMove(sx, sy, wx, wy, before, primary){
  const refs = [...ED.sel];
  // les piques collées à un bloc déplacé le suivent (comme un groupe), sauf avec Alt
  if(!altFree()) for(const ref of ED.sel) if(ref.l === 'platforms' || ref.l === 'walls') for(const s of spikesOn(ref)) if(!refs.some(r => ED.same(r, s))) refs.push(s);
  const orig = refs.map(ref => { const o = ED.clone(ED.get(ref)); if(ref.l === 'enemies') o.box = ED.box(ref); return o; });
  const pi = Math.max(0, primary ? refs.findIndex(r => ED.same(r, primary)) : 0);
  V.drag = {kind:'move', refs, orig, pi, wx, wy, before, moved:false};
}
cv.addEventListener('pointermove', ev => {
  const [sx, sy] = ptr(ev), [wx, wy] = toW(sx, sy);
  V.alt = ev.altKey;
  ED.mouse = {x:sx, y:sy, wx, wy, in:true};
  const pc = document.getElementById('posCurseur'); if(pc) pc.textContent = 'x ' + Math.round(wx) + ' · y ' + Math.round(wy);
  const d = V.drag;
  V.dirty = true;
  if(!d){
    const h = handleAt(sx, sy);
    V.hover = ED.tool === 'place' ? null : V.hit(wx, wy);
    cv.style.cursor = h ? (h.kind ? 'move' : ({tl:'nwse-resize', br:'nwse-resize', tr:'nesw-resize', bl:'nesw-resize', tc:'ns-resize', bc:'ns-resize', ml:'ew-resize', mr:'ew-resize'}[h.id])) : V.space ? 'grab' : '';
    return;
  }
  if(d.kind === 'pan'){ ED.cam.x = d.cx - (sx - d.sx) / ED.cam.z; ED.cam.y = d.cy - (sy - d.sy) / ED.cam.z; V.camChanged(); return; }
  if(d.kind === 'erase'){ eraseAt(wx, wy); return; }
  if(d.kind === 'marquee'){
    d.x1 = wx; d.y1 = wy;
    const m = normRect(d.x0, d.y0, d.x1, d.y1);
    const got = ED.all().filter(ref => ref.l !== 'lava' && (() => { const b = ED.box(ref); return b && b.x < m.x + m.w && b.x + b.w > m.x && b.y < m.y + m.h && b.y + b.h > m.y; })());
    ED.sel = d.add ? [...d.base, ...got.filter(r => !d.base.some(b => ED.same(b, r)))] : got;
    ED.selChanged(true);
    return;
  }
  if(d.kind === 'draw'){ d.x1 = V.snap(wx); d.y1 = V.snap(wy); return; }
  if(d.kind === 'move'){
    let dx = wx - d.wx, dy = wy - d.wy;
    if(!d.moved && Math.abs(dx) * ED.cam.z < 3 && Math.abs(dy) * ED.cam.z < 3) return;
    d.moved = true;
    // la grille s'applique à l'élément tenu (ses coordonnées restent rondes), les autres suivent du même décalage
    const p0 = posOf(d.refs[d.pi], d.orig[d.pi]);
    dx = V.snap(p0.x + dx) - p0.x; dy = V.snap(p0.y + dy) - p0.y;
    const ref = d.refs[d.pi], o = d.orig[d.pi];
    if(ref.l !== 'enemies' && ref.l !== 'lava'){
      const b0 = ref.l === 'coins' ? {x:o[0] - 8, y:o[1] - 8, w:16, h:16} : (() => { const keep = ED.get(ref); moveTo(ref, o, 0, 0); const b = ED.box(ref); void keep; return b; })();
      const skip = r => d.refs.some(s => ED.same(s, r));
      dx += edgeSnap([b0.x + dx, b0.x + b0.w + dx], 'x', skip);
      dy += edgeSnap([b0.y + dy, b0.y + b0.h + dy], 'y', skip);
    }
    if(ref.l === 'spikes' && !o.lava){   // aimant des piques : la rangée tenue se colle au bord proche (tout le groupe suit)
      moveTo(ref, o, dx, dy);
      const st = spikeStick(ED.get(ref), r => d.refs.some(s => ED.same(s, r)));
      if(st){ dx += st.gx + st.cx; dy += st.gy + st.cy; }
    }
    d.refs.forEach((r, k) => moveTo(r, d.orig[k], dx, dy));
    ED.changed('live');
    return;
  }
  if(d.kind === 'resize'){ resizeDrag(d, wx, wy); ED.changed('live'); }
});
cv.addEventListener('pointerup', ev => {
  const d = V.drag; V.drag = null; cv.classList.remove('tient');
  if(!d) return;
  if(d.kind === 'draw'){ commitDraw(d); ED.push(d.before); ED.changed(); return; }
  if(d.kind === 'pan') return;
  if(d.kind === 'marquee'){ ED.selChanged(); V.dirty = true; return; }
  if(d.before && ED.snap() !== d.before){ ED.push(d.before); ED.changed(); }
  else V.dirty = true;
});
cv.addEventListener('pointerleave', () => { ED.mouse.in = false; V.hover = null; V.dirty = true; });
cv.addEventListener('wheel', ev => {
  ev.preventDefault();
  const [sx, sy] = ptr(ev);
  const k = ev.deltaMode === 1 ? 20 : 1;
  // pavé tactile : un glissement à deux doigts vers la gauche/droite (deltaX) déplace la vue
  if(!ev.ctrlKey && Math.abs(ev.deltaX) > Math.abs(ev.deltaY)){ ED.cam.x += ev.deltaX * k / ED.cam.z; V.camChanged(); return; }
  if(ev.shiftKey && !ev.ctrlKey){ ED.cam.x += ev.deltaY * k / ED.cam.z; V.camChanged(); return; }   // Maj + molette : gauche/droite
  if(ev.altKey && !ev.ctrlKey){ ED.cam.y += ev.deltaY * k / ED.cam.z; V.camChanged(); return; }     // Alt + molette : haut/bas
  V.zoomAt(sx, sy, Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0015)));
}, {passive:false});

function eraseAt(wx, wy){
  const h = V.hit(wx, wy);
  if(!h || h.l === 'start') return;
  const lost = ED.remove([h]);
  V.drag && (V.drag.n += 1);
  if(lost) ED.toast(lost + (lost > 1 ? ' ennemis supprimés' : ' ennemi supprimé') + ' avec sa plateforme (Ctrl+Z pour annuler).');
  ED.changed('live');
  if(V.drag && V.drag.kind === 'erase' && V.drag.before){ /* l'historique est enregistré au lâcher */ }
}

function resizeDrag(d, wx, wy){
  const o = ED.get(d.ref), O = d.orig, b = d.box, id = d.h.id, ref = d.ref;
  const sn = v => V.snap(v);
  const skip = r => ED.same(r, ref);
  if(id === 'mmin' || id === 'mmax'){
    const m = o.move, h = b.h;
    if(m.axis === 'x'){ const v = id === 'mmin' ? sn(wx) : sn(wx) - o.w; m[id === 'mmin' ? 'min' : 'max'] = v; }
    else { const v = id === 'mmin' ? sn(wy) : sn(wy) - h; m[id === 'mmin' ? 'min' : 'max'] = v; }
    return;
  }
  if(id === 'efrom' || id === 'eto'){
    const p = room().platforms[o.on]; if(!p) return;
    const v = Math.max(0, Math.min(p.w, sn(wx - p.x)));
    if(id === 'efrom') o.from = Math.min(v, Math.max(0, Math.min(o.to, p.w) - ED.S.enemy.w));
    else o.to = Math.max(v, o.from + ED.S.enemy.w);
    return;
  }
  if(id === 'bax'){ o.ax = Math.max(0, Math.round(Math.abs(wx - (o.x + ED.S.bat.w / 2)))); return; }
  if(id === 'bay'){ o.ay = Math.max(0, Math.round(Math.abs((o.y + ED.S.bat.h / 2) - wy))); return; }
  // rectangle : le bord tenu suit la souris (grille + bords des autres éléments)
  let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
  const ex = v => { const s = sn(v); return s + edgeSnap([s], 'x', skip); }, ey = v => { const s = sn(v); return s + edgeSnap([s], 'y', skip); };
  const min = Math.max(2, ED.grid || 2);
  if(id.includes('l')) x0 = Math.min(ex(wx), x1 - min);
  if(id.includes('r')) x1 = Math.max(ex(wx), x0 + min);
  if(id[0] === 't') y0 = Math.min(ey(wy), y1 - min);
  if(id[0] === 'b') y1 = Math.max(ey(wy), y0 + min);
  if(ref.l === 'pours'){   // la boîte comprend le bec (au-dessus de y) : y et h sont ceux de la coulée
    o.x = x0; o.w = x1 - x0;
    if(id[0] === 't') o.y = Math.min(sn(wy + ED.MECA.becH), y1 - min);   // la grille s'applique au bas du bec (y), pas au haut de la boîte
    o.h = Math.max(min, y1 - o.y);
    return;
  }
  if(ref.l === 'spikes'){
    if(O.side){ o.y = y0; o.h = y1 - y0; }
    else { o.x = x0; o.w = x1 - x0; }
    // aimant : la rangée se colle à la face proche, et le bord tiré s'arrête au bout du support s'il en est à 8 px ou moins
    if(!O.lava){
      const st = spikeStick(o, skip);
      if(st){
        const sd = !!O.side, k0 = sd ? 'y' : 'x', kl = sd ? 'h' : 'w', q = sd ? 'x' : 'y';
        o[q] += sd ? st.gx : st.gy;
        const lead = sd ? id[0] === 't' : id.includes('l'), trail = sd ? id[0] === 'b' : id.includes('r');
        if(lead && Math.abs(o[k0] - st.lo) <= STICK){ o[kl] += o[k0] - st.lo; o[k0] = st.lo; }
        if(trail && Math.abs(o[k0] + o[kl] - st.hi) <= STICK) o[kl] = st.hi - o[k0];
      }
    }
    return;
  }
  o.x = x0; o.w = x1 - x0;
  if(y0 !== b.y || y1 !== b.y + b.h){ o.y = y0; o.h = y1 - y0; }
  if(o.move && O.move){ const d0 = o.move.axis === 'x' ? o.x - O.x : o.y - O.y; o.move.min = O.move.min + d0; o.move.max = O.move.max + d0; }
}

// pipette : l'élément devient le modèle à placer
ED.pickFrom = ref => {
  const o = ED.clone(ED.get(ref));
  if(ref.l === 'coins'){ ED.setTpl({l:'coins', o:{}, label:'Pièce (pipette)'}); return; }
  delete o.note;
  const rect = ['platforms', 'walls'].includes(ref.l) || (ref.l === 'flips' && o.w) || ref.l === 'spikes';
  ED.setTpl({l:ref.l, o, rect, label:ED.nom(ref).replace(/ #\d+$/, '') + ' (pipette)'});
  ED.toast('Modèle repris : ' + ED.nom(ref).replace(/ #\d+$/, '') + '. Clique pour le poser.');
};
})();
