// =====================================================================
//  v64 : LES MÉCANISMES (La Tour, La Forteresse, le Nid de la Pie)
//  - contrepoids : deux plateformes `{pulley:'a', drop:90}` (même nom) pendues à une corde qui passe sur deux
//    poulies. Le poids de XELIAX (ou d'un ennemi) fait descendre l'une et monter l'autre, d'au plus `drop` px ;
//    sans poids, elles reviennent à l'équilibre. Tête en bas, XELIAX pousse vers le haut : ça part dans l'autre sens.
//    `top` (facultatif, sur l'une des deux) = hauteur des poulies.
//  - interrupteurs : dalle-bouton `plates:[{x, y, w, link, time, ceil, tete}]` (on s'y pose) et cible
//    `targets:[{x, y, link, time}]` (on tire dessus). Ils ouvrent tout ce qui porte le même `link` :
//    herses `walls:[{…, herse:'a'}]` (elles montent) et ponts-levis `platforms:[{…, bridge:'left'|'right', link:'a'}]`
//    (ils s'abaissent). `time` = images d'ouverture (0 ou absent = pour toujours). Une dalle tenue garde ouvert.
//  - mâchicoulis `pours:[{x, y, h, w, period, on, phase}]` : un bec au plafond verse un rideau de lave de h px,
//    `on` images toutes les `period` images ; avant, il rougeoie et goutte pendant MECH_WARN images.
//  Lisibilité : un interrupteur et ce qu'il ouvre portent la même couleur (losange) ; un minuteur entoure ce qui
//  va se refermer ; chaque mécanisme a son son.
//  Jamais injuste : une herse ne se referme pas sur XELIAX, un pont ne se relève pas sous lui, une coulée
//  n'est jamais dans le noir (elle prévient toujours).
// =====================================================================

const MECH_WARN = 50, MECH_COLS = ['#ffd54a', '#7df9ff', '#ff8ae6', '#9dff5a', '#ffa34a'];
const PULLEY_SINK = 1.0;  // px/image : descente d'un plateau chargé (1,7 avant v0.10 : jugé trop dur)
let MECH = {links:{}, t:0, plates:[], targets:[], pours:[], pairs:[], cols:{}};

// couleur d'un lien : dans l'ordre d'apparition dans la salle (a = jaune, b = cyan…)
const mechCol = link => MECH.cols[link] || '#ffd54a';
const linkOn = link => { const L = MECH.links[link]; return !!L && L.t > 0; };

// appelé par loadRoom, une fois platforms construites (murs compris)
function mechLoad(){
  const M = MECH = {links:{}, t:0, plates:[], targets:[], pours:[], pairs:[], cols:{}};
  const n0 = room.platforms.length, names = {};
  const col = l => { if(l && !(l in M.cols)) M.cols[l] = MECH_COLS[Object.keys(M.cols).length % MECH_COLS.length]; };
  (room.walls || []).forEach((w, k) => {
    const p = platforms[n0 + k];
    if(p && w.herse){ p.herse = w.herse; p.mech = true; p.oy = p.y; p.hk = 0; col(w.herse); }
  });
  for(const p of platforms){
    if(p.pulley){ (names[p.pulley] = names[p.pulley] || []).push(p); p.oy = p.y; }
    if(p.bridge){ p.mech = true; p.bk = 0; p.gone = true; col(p.link); }
  }
  for(const k in names){
    const [a, b] = names[k];
    if(!a || !b) continue;
    const drop = a.drop || b.drop || 90;
    M.pairs.push({a, b, t:0, drop, top:a.top !== undefined ? a.top : b.top !== undefined ? b.top : Math.min(a.oy, b.oy) - drop - 40, snd:0});
  }
  M.plates = (room.plates || []).map(o => ({...o, w:o.w || 40, down:0, on:false}));
  M.targets = (room.targets || []).map(o => ({...o, hit:0}));
  M.pours = (room.pours || []).map(o => ({...o, w:o.w || 26, period:o.period || 180, on:o.on || 70, phase:o.phase || 0}));
  for(const o of M.plates) col(o.link);
  for(const o of M.targets) col(o.link);
}

// un interrupteur s'active : tout ce qui porte ce lien s'ouvre (time = 0 : pour toujours)
function mechTrigger(link, time, x, y){
  if(!link) return;
  const L = MECH.links[link] || (MECH.links[link] = {t:0, max:0});
  const first = !(L.t > 0);
  if(time){ if(L.t !== Infinity){ L.t = Math.max(L.t, time); L.max = time; } }
  else { L.t = Infinity; L.max = 0; }
  if(first){
    SFX.declic();
    // un éclat de la couleur du lien sur chaque mécanisme ouvert : on voit ce que l'interrupteur a fait
    for(const p of platforms) if((p.herse === link || (p.bridge && p.link === link)) && onScreenRect(p.x, p.y - p.h, p.w, p.h * 2))
      sparkle(p.x + p.w / 2, p.herse ? p.y + p.h - 10 : p.y, 10, mechCol(link));
    if(x !== undefined) ring(x, y, mechCol(link), 4, 30, 18);
  }
}
const onScreenRect = (x, y, w, h) => x + w > camX - 40 && x < camX + W + 40 && y + h > camY - 40 && y < camY + H + 40;

// le cycle d'un mâchicoulis : 0 … period-1 (0 … WARN-1 = il prévient, puis il verse `on` images)
const pourC = o => (((MECH.t + o.phase) % o.period) + o.period) % o.period;
// le rideau de lave versé maintenant : [haut, bas] (null s'il ne verse pas)
function pourSpan(o){
  const c = pourC(o) - MECH_WARN;
  if(c < 0 || c >= o.on) return null;
  const grow = Math.min(1, (c + 1) / 9), tail = Math.max(0, (c - (o.on - 9)) / 9);
  return [o.y + tail * o.h, o.y + grow * o.h];
}

// appelé par updateWorld après les plateformes (avant les piques qui suivent les plateformes et les ennemis)
function mechUpdate(){
  const M = MECH;
  M.t++;
  const G = gdir;
  // dalles-boutons : XELIAX debout dessus (pieds sur la dalle, ou tête en bas sous une dalle au plafond)
  for(const pl of M.plates){
    const feet = G > 0 ? player.y + player.h : player.y;
    let on = !player.dead && player.onGround && player.x + player.w > pl.x + 2 && player.x < pl.x + pl.w - 2 && Math.abs(feet - pl.y) < 3 && (!!pl.ceil === G < 0);
    // `tete` : une dalle de plafond qu'on enfonce d'un coup de tête en sautant. Dans une salle sans orbe de gravité, toute dalle
    // de plafond marche ainsi : autrement rien ne pourrait jamais l'enfoncer.
    if((pl.tete || pl.ceil && !flips.length && room.startG !== -1) && !on && G > 0 && !player.dead && !player.onGround && player.x + player.w > pl.x - 4 && player.x < pl.x + pl.w + 4 && Math.abs(player.y - pl.y) < 3) on = true;
    if(on && !pl.on){ SFX.dalle(); dust(pl.x + pl.w / 2, pl.y, 4, G); }
    pl.on = on;
    pl.down = on ? Math.min(1, pl.down + 0.3) : Math.max(0, pl.down - 0.08);
    if(on) mechTrigger(pl.link, pl.time, pl.x + pl.w / 2, pl.y);
  }
  // minuteurs : tic-tac qui accélère vers la fin
  for(const k in M.links){
    const L = M.links[k];
    if(!(L.t > 0) || L.t === Infinity) continue;
    L.t--;
    const fast = L.t < 90;
    if(L.t > 0 && L.t % (fast ? 12 : 30) === 0) SFX.tic(fast);
    if(L.t === 0) SFX.ticFin();
  }
  // herses : elles montent (vite) quand leur lien est ouvert, redescendent (lentement) sinon, sans jamais écraser XELIAX
  for(const p of platforms){
    if(!p.herse) continue;
    const want = linkOn(p.herse) ? 1 : 0, prev = p.y;
    const k = clamp(p.hk + (want > p.hk ? 0.07 : want < p.hk ? -0.03 : 0), 0, 1), ny = p.oy - k * p.h;
    if(ny > p.y && !player.dead && overlap(player, {x:p.x, y:ny, w:p.w, h:p.h})){ p.dy = 0; if(frame % 20 === 0) SFX.herseBloque(); continue; }
    if(k > p.hk && p.hk === 0) SFX.herseMonte();
    if(k === 0 && p.hk > 0){ SFX.herseTombe(); dust(p.x + p.w / 2, p.oy + p.h, 6); addShake(1.5); }
    p.hk = k; p.y = ny; p.dy = p.y - prev;
  }
  // ponts-levis : ils s'abaissent quand leur lien est ouvert ; ils ne se relèvent pas sous XELIAX
  for(const p of platforms){
    if(!p.bridge) continue;
    const want = linkOn(p.link), onIt = player.standingOn === p && !player.dead;
    const was = p.bk;
    if(want) p.bk = Math.min(1, p.bk + 0.05);
    else if(!onIt) p.bk = Math.max(0, p.bk - 0.03);
    const wasGone = p.gone;
    p.gone = p.bk < 1;
    if(wasGone && !p.gone){ SFX.pontPose(); dust(p.x + p.w / 2, p.y, 6); addShake(2); }
    if(was === 1 && p.bk < 1) SFX.pontLeve();
  }
  // contrepoids : le côté le plus lourd descend (tête en bas, XELIAX pousse vers le haut)
  for(const P of M.pairs){
    const wt = q => (player.standingOn === q && !player.dead ? G : 0)
      + enemies.reduce((s, e) => s + (e.alive && platforms[e.on] === q ? (e.ceil ? -0.5 : 0.5) : 0), 0);
    const want = clamp(wt(P.a) - wt(P.b), -1, 1) * P.drop, prev = P.t;
    // v0.10 (trop dur, dit l'utilisateur) : un plateau chargé descend plus lentement : le temps de sauter
    const sp = Math.abs(want) < 0.01 ? 0.8 : PULLEY_SINK;
    P.t += clamp(want - P.t, -sp, sp);
    P.a.y = P.a.oy + P.t; P.b.y = P.b.oy - P.t;
    P.a.dy = P.t - prev; P.b.dy = prev - P.t;
    if(Math.abs(P.t - prev) > 0.3){ if(P.snd++ % 16 === 0 && onScreenRect(P.a.x, P.top, P.b.x - P.a.x + P.b.w, 200)) SFX.poulie(); }
    else P.snd = 0;
  }
  // mâchicoulis : gouttes d'alerte, puis la coulée qui tue au contact
  for(const o of M.pours){
    const c = pourC(o), near = onScreenRect(o.x - 20, o.y - 20, o.w + 40, o.h + 40);
    if(near && c === 0) SFX.grondement();
    if(near && c < MECH_WARN && c % 9 === 0) particles.push({x:o.x + 5 + Math.random() * (o.w - 10), y:o.y + 2, vx:0, vy:1, life:22, max:22, color:'#ff9a3c', grav:0.25, size:2.6, type:'dot'});
    if(near && c === MECH_WARN) SFX.coulee();
    const s = pourSpan(o);
    if(!s) continue;
    if(near && s[1] >= o.y + o.h - 1 && frame % 3 === 0) particles.push({x:o.x + Math.random() * o.w, y:o.y + o.h - 2, vx:(Math.random() - 0.5) * 3, vy:-1.5 - Math.random() * 2, life:20, max:20, color:Math.random() < 0.5 ? '#ffb347' : '#ffe08a', grav:0.18, size:2.6, type:'dot'});
    if(!player.dead && player.invuln <= 0 && state === 'play' && overlap(player, {x:o.x + 4, y:s[0], w:o.w - 8, h:s[1] - s[0]})){ burst(player.x + player.w / 2, player.y + player.h / 2, 12, '#ff8a3c', 3, 26); killPlayer(); }
  }
  for(const t of M.targets) if(t.hit > 0) t.hit--;
}

// un tir de XELIAX touche-t-il une cible ? (appelé pour chaque tir avant les murs : la cible est posée sur un mur)
function mechShot(s){
  for(const t of MECH.targets){
    if(!overlap(s, {x:t.x - 12, y:t.y - 12, w:24, h:24})) continue;
    s.dead = true; t.hit = 14;
    burst(t.x, t.y, 8, mechCol(t.link), 2.2, 18, 0.05, 2.6, 'star');
    SFX.cible(); addShake(1);
    mechTrigger(t.link, t.time, t.x, t.y);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- dessin
// le losange de couleur qui relie un interrupteur à ce qu'il ouvre
function mechRune(x, y, link, lit){
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = lit ? mechCol(link) : 'rgba(20,14,40,0.75)'; ctx.fillRect(-3.6, -3.6, 7.2, 7.2);
  ctx.strokeStyle = mechCol(link); ctx.lineWidth = 1.6; ctx.strokeRect(-3.6, -3.6, 7.2, 7.2);
  ctx.restore();
}
// le minuteur : un anneau qui se vide (dessiné au-dessus de ce qui va se refermer)
function mechTimer(x, y, link){
  const L = MECH.links[link];
  if(!L || !(L.t > 0) || L.t === Infinity || !L.max) return;
  const k = L.t / L.max, warn = L.t < 90 && frame % 12 < 6;
  ctx.save(); ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(20,14,40,0.7)'; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
  ctx.strokeStyle = warn ? '#ffffff' : mechCol(link); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, 9, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  ctx.restore();
}

// derrière les blocs : herses (elles rentrent dans la maçonnerie au-dessus), cordes et poulies des contrepoids
function mechDrawBack(){
  for(const p of platforms){
    if(!p.herse) continue;
    const x = ix(p), y = iy(p);
    if(!onView(x, y, p.w, p.h, 30)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(10,8,24,0.35)'; ctx.fillRect(x, p.oy, p.w, p.h);   // l'ombre du passage
    ctx.beginPath(); ctx.rect(x - 4, p.oy, p.w + 8, p.h + 4); ctx.clip();      // elle rentre dans le linteau en montant
    // v0.10.01 : la grille est gardée en image (08b) : barreaux ronds, traverses rivetées, éclairés du bon côté
    objSpr('herse' + p.w + 'x' + p.h, x, y, [0, 0, p.w, p.h], L => {
      const g = L.x > 0.1 ? ['#2a2c40', '#6d7190', '#c9cee6', '#4a4d6a'] : ['#4a4d6a', '#c9cee6', '#6d7190', '#2a2c40'];
      for(let bx = 5; bx < p.w - 2; bx += 11){ ctx.fillStyle = '#1b1c2e'; ctx.fillRect(bx - 3, 0, 6, p.h - 2); ctx.fillStyle = gradH2(bx - 2.2, bx + 2.2, ...g); ctx.fillRect(bx - 2.2, 0, 4.4, p.h - 2); }
      const bande = (by, bh) => { ctx.fillStyle = 'rgba(10,8,24,0.4)'; ctx.fillRect(0, by + bh, p.w, 2); ctx.fillStyle = gradV(by, by + bh, '#7d82a2', '#4a4d6a', '#2f3149'); ctx.fillRect(0, by, p.w, bh);
        for(let bx = 5; bx < p.w - 2; bx += 11){ ctx.fillStyle = '#d3d7ec'; ctx.beginPath(); ctx.arc(bx, by + bh / 2 - 0.3, 1.1, 0, TAU); ctx.fill(); } };
      for(let by = 12; by < p.h - 8; by += 26) bande(by, 5);
      bande(p.h - 6, 6);
    });
    mechRune(x + p.w / 2, y + p.h - 14, p.herse, linkOn(p.herse));
    ctx.restore();
  }
  for(const P of MECH.pairs){
    const a = P.a, b = P.b, ax = ix(a) + a.w / 2, bx = ix(b) + b.w / 2, ay = iy(a), by = iy(b), ty = P.top;
    if(!onView(Math.min(ax, bx) - 20, ty - 20, Math.abs(bx - ax) + 40, Math.max(ay, by) - ty + 40, 20)) continue;
    ctx.save();
    ctx.strokeStyle = '#3a2610'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ty); ctx.lineTo(bx, ty); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = '#d2a66a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ty); ctx.lineTo(bx, ty); ctx.lineTo(bx, by); ctx.stroke();
    // deux attaches en V sous chaque plateforme
    for(const [q, qx, qy] of [[a, ix(a), ay], [b, ix(b), by]]){
      ctx.beginPath(); ctx.moveTo(qx + 6, qy); ctx.lineTo(qx + q.w / 2, qy - 16); ctx.lineTo(qx + q.w - 6, qy); ctx.stroke();
    }
    // les poulies tournent avec la corde
    for(const wx of [ax, bx]){
      ctx.save(); ctx.translate(wx, ty); ctx.rotate(P.t * 0.12 * (wx === ax ? 1 : -1));
      objSpr('poulie', 0, 0, [-12, -12, 24, 24], () => {   // v0.10.01 : roue à gorge (en image, 08b) ; la lumière, elle, ne tourne pas
        ctx.fillStyle = '#5a5e7e'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1d1442'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.strokeStyle = '#363956'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 7.6, 0, TAU); ctx.stroke();
        for(const [c, l] of [['#2c2f48', 3.2], ['#aeb3cf', 1.9]]){ ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); for(let i = 0; i < 3; i++){ const an = i * TAU / 3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * 7, Math.sin(an) * 7); } ctx.stroke(); }
        ctx.fillStyle = '#d9b36a'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, TAU); ctx.fill();
      });
      ctx.restore();
      formShade(wx, ty, 9.6, 9.6, 0.9);
    }
    ctx.restore();
  }
}

// devant les blocs : ponts-levis, dalles, cibles
function mechDrawFront(){
  for(const p of platforms){
    if(!p.bridge || !onView(p.x - p.w, p.y - p.w - 60, p.w * 3, p.w + 80, 20)) continue;
    const left = p.bridge !== 'right', hx = left ? p.x : p.x + p.w, hy = p.y;
    const ang = (1 - p.bk) * Math.PI / 2 * (left ? -1 : 1);
    ctx.save();
    // le poteau et sa chaîne
    const postX = left ? hx - 10 : hx, postTop = hy - 64;
    objSpr('pont_poteau' + p.h, postX, postTop, [-2, -2, 14, 68 + p.h], L => {   // v0.10.01 : en image (08b)
      ctx.fillStyle = '#5c4a74'; ctx.fillRect(0, 0, 10, 64 + p.h);
      for(let yy = 0, i = 0; yy < 64 + p.h; yy += 11, i++){ pierre(0.8, yy + 0.6, 8.4, 10, L, hash(i * 5 + 1), 1); ctx.fillStyle = 'rgba(20,12,44,0.5)'; ctx.fillRect(0, yy + 10.4, 10, 0.9); }
      boiteVolume(0, 0, 10, 64 + p.h, 0.1, L, 0.8);
      ctx.strokeStyle = '#1d1442'; ctx.lineWidth = 1.4; ctx.strokeRect(0, 0, 10, 64 + p.h);
    }, true);
    const sx = left ? 1 : -1, ex = hx + sx * Math.cos(ang) * p.w, ey = hy + sx * Math.sin(ang) * p.w;
    ctx.strokeStyle = '#8d91ad'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(postX + 5, postTop + 4); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    // le tablier
    ctx.translate(hx, hy); ctx.rotate(ang); if(!left) ctx.scale(-1, 1);
    objSpr('pont_tablier' + p.w + 'x' + p.h, 0, 0, [-2, -2, p.w + 4, p.h + 4], () => {   // v0.10.01 : en image (08b)
      ctx.fillStyle = gradV(0, p.h, '#c08446', '#a0662f', '#6b3e1c'); ctx.fillRect(0, 0, p.w, p.h);
      for(let xx = 0, i = 0; xx < p.w; xx += 14, i++){
        const q = hash(i * 7 + 3), l = Math.min(14, p.w - xx); ctx.fillStyle = q < 0.5 ? `rgba(255,214,150,${0.3 * (0.5 - q)})` : `rgba(50,22,8,${0.4 * (q - 0.5)})`; ctx.fillRect(xx, 0, l, p.h);
        if(xx){ ctx.fillStyle = 'rgba(48,24,10,0.75)'; ctx.fillRect(xx - 0.5, 0, 1, p.h); ctx.fillStyle = 'rgba(255,226,180,0.32)'; ctx.fillRect(xx + 0.6, 0, 0.8, p.h); }
      }
      ctx.fillStyle = 'rgba(255,232,192,0.55)'; ctx.fillRect(1, 1, p.w - 2, 1.2);
      ctx.fillStyle = 'rgba(20,10,20,0.35)'; ctx.fillRect(4, p.h / 2 + 2, p.w - 8, 1.6);
      ctx.fillStyle = gradV(p.h / 2 - 2, p.h / 2 + 2, '#8f94b4', '#3f425c'); ctx.fillRect(4, p.h / 2 - 2, p.w - 8, 4);
      ctx.fillStyle = '#dfe2f3'; for(let xx = 9; xx < p.w - 6; xx += 14){ ctx.beginPath(); ctx.arc(xx, p.h / 2 - 0.2, 0.9, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#3a1f0e'; ctx.lineWidth = 1.6; ctx.strokeRect(0, 0, p.w, p.h);
    });
    ctx.restore();
    mechRune(postX + 5, postTop - 8, p.link, linkOn(p.link));
    mechTimer(postX + 5, postTop - 24, p.link);
  }
  for(const p of platforms) if(p.herse && onView(p.x, p.oy - 40, p.w, p.h + 40, 20)) mechTimer(p.x + p.w / 2, p.oy - 16, p.herse);
  for(const pl of MECH.plates){
    if(!onView(pl.x, pl.y - 20, pl.w, 40, 20)) continue;
    const s = pl.ceil ? -1 : 1, th = 7 - 5 * pl.down, top = pl.ceil ? pl.y : pl.y - th, lit = pl.on || linkOn(pl.link);
    ctx.save();
    // le cadre de pierre (toujours visible), puis la dalle qui s'enfonce, avec une bande de la couleur du lien
    rr(pl.x - 4, pl.ceil ? pl.y : pl.y - 3, pl.w + 8, 3, 1.5); ctx.fillStyle = '#3b3e58'; ctx.fill();
    rr(pl.x, top, pl.w, th + 0.5, 2); ctx.fillStyle = pl.on ? '#d9d2f4' : '#a19cc0'; ctx.fill();
    // v0.10.01 : arête claire dessus, tranche sombre dessous
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(pl.x + 2, pl.ceil ? top + th - 1 : top + 0.4, pl.w - 4, 0.9);
    if(th > 4){ ctx.fillStyle = 'rgba(29,20,66,0.32)'; ctx.fillRect(pl.x + 1, pl.ceil ? top + 0.5 : top + th - 1.8, pl.w - 2, 1.8); }
    rr(pl.x, top, pl.w, th + 0.5, 2); ctx.strokeStyle = '#1d1442'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = lit ? mechCol(pl.link) : 'rgba(29,20,66,0.45)'; ctx.fillRect(pl.x + 5, pl.ceil ? top + th - 2.5 : top + 1.5, pl.w - 10, 2);
    mechRune(pl.x + pl.w / 2, pl.y - s * (th + 9), pl.link, lit);
    ctx.restore();
  }
  for(const t of MECH.targets){
    if(!onView(t.x - 20, t.y - 40, 40, 60, 20)) continue;
    const on = linkOn(t.link), sh = t.hit > 0 ? Math.sin(t.hit * 1.6) * 2 : 0;
    ctx.save(); ctx.translate(t.x + sh, t.y);
    // v0.10.01 : cible de bois peint, bombée (en image, 08b)
    const cc = mechCol(t.link), choc = t.hit > 8;
    objSpr(choc ? 'cible_choc' : 'cible' + cc + (on ? 1 : 0), 0, 0, [-14, -14, 28, 28], () => {
      for(const [r, c] of [[12.4, '#3a1f0e'], [11, '#f3e6c8'], [8, cc], [5, '#f3e6c8'], [2.6, on ? cc : '#c0392b']]){
        ctx.fillStyle = choc ? '#ffffff' : c; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        if(!choc && r < 12){ ctx.strokeStyle = 'rgba(58,31,14,0.4)'; ctx.lineWidth = 0.8; ctx.stroke(); }
      }
      if(!choc){ ctx.strokeStyle = 'rgba(58,31,14,0.22)'; ctx.lineWidth = 0.8; for(const v of [-5.5, 0.5, 6.5]){ ctx.beginPath(); ctx.moveTo(-Math.sqrt(121 - v * v), v); ctx.lineTo(Math.sqrt(121 - v * v), v); ctx.stroke(); } formShade(0, 0, 11, 11, 0.8); }
    });
    if(!on){ const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12); ctx.strokeStyle = `rgba(255,214,90,${0.3 + 0.4 * pulse})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 15 + pulse * 2, 0, TAU); ctx.stroke(); }
    ctx.restore();
    mechTimer(t.x, t.y - 24, t.link);
  }
}

// les mâchicoulis : le bec dans le plafond, la lave qui rougeoie, puis la coulée
function mechDrawPours(){
  for(const o of MECH.pours){
    if(!onView(o.x - 10, o.y - 16, o.w + 20, o.h + 20, 20)) continue;
    const c = pourC(o), warn = c < MECH_WARN ? c / MECH_WARN : 0, s = pourSpan(o);
    ctx.save();
    // le bec : une console de pierre avec une gueule sombre
    objSpr('bec' + o.w, o.x, o.y, [-9, -16, o.w + 18, 20], L => {   // v0.10.01 : en image (08b)
      rr(-7, -14, o.w + 14, 16, 3); ctx.fillStyle = '#65547b'; ctx.fill(); ctx.save(); ctx.clip();
      for(let i = 0, n = Math.max(2, Math.round((o.w + 14) / 13)), l = (o.w + 14) / n; i < n; i++) pierre(-7 + i * l + 0.6, -13.4, l - 1.2, 9, L, hash(i * 3 + 2), 1.1);
      ctx.fillStyle = 'rgba(20,12,44,0.55)'; ctx.fillRect(-7, -4.6, o.w + 14, 1); ctx.restore(); boiteVolume(-7, -14, o.w + 14, 16, 3, L);
      rr(-7, -14, o.w + 14, 16, 3); ctx.strokeStyle = '#1d1442'; ctx.lineWidth = 1.6; ctx.stroke();
    }, true);
    ctx.fillStyle = warn ? `rgb(${Math.round(60 + 195 * warn)},${Math.round(30 + 110 * warn)},20)` : s ? '#ffb347' : '#1a1020';
    ctx.fillRect(o.x + 2, o.y - 4, o.w - 4, 5);
    if(s){
      const wob = Math.sin(frame * 0.4) * 1.5;
      ctx.beginPath(); ctx.moveTo(o.x + 3, s[0]); ctx.lineTo(o.x + o.w - 3, s[0]);
      ctx.lineTo(o.x + o.w - 2 + wob, s[1]); ctx.lineTo(o.x + 2 - wob, s[1]); ctx.closePath();
      ctx.translate(o.x, 0); ctx.fillStyle = gradGarde('coulee' + o.w, () => gradH2(0, o.w, '#c23314', '#ff8a2e', '#ffd36a', '#fff0b0', '#ffb347', '#c23314')); ctx.fill();
      // v0.10.01 : la coulée descend : filets clairs et croûte sombre qui filent vers le bas
      const len = s[1] - s[0];
      for(let i = 0; i < 4; i++){ const l = 14 + i * 5, yy = s[0] + (REDUCED ? i * 31 : frame * 3.4 + i * 37) % Math.max(1, len), hh = Math.min(l, s[1] - yy); ctx.fillStyle = i % 2 ? 'rgba(120,24,10,0.4)' : 'rgba(255,248,206,0.6)'; ctx.fillRect(o.w * (0.24 + i * 0.16), yy, 1.8, hh); }
      ctx.translate(-o.x, 0);
    } else if(warn > 0){
      // l'ombre de la coulée qui arrive, au sol : on voit où elle tombera
      ctx.fillStyle = `rgba(255,120,40,${0.12 + 0.25 * warn})`; ctx.fillRect(o.x + 2, o.y + o.h - 4, o.w - 4, 4);
    }
    ctx.restore();
  }
}
