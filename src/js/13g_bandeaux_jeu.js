// =====================================================================
//  v64 : BANDEAUX EN JEU (titres de salle, cinématiques des boss, cadeaux, bulles).
//  Un seul style, celui du jeu : cartouche plein, ombre dure décalée (pas de flou), coins de 6 px,
//  un seul accent (l'onglet qui porte le petit titre). Plus de bandes en dégradé ni de halos.
//  Chargé après 13_interface_menus.js : son drawBanner remplace l'ancien (qui peut être supprimé).
// =====================================================================
// v64 (passe 2, A7) : une seule palette, celle des menus (PAL, 13_interface_menus.js, chargé avant) ; seul `ink` reste
// à part : le texte des bulles blanches
const CART = {night:PAL.prune, shadow:PAL.ombre, ink:'#1d1442', cream:PAL.creme, soft:PAL.texte2,
  crumb:PAL.mie, crust:PAL.croute, sel:PAL.jaune, boss:'#ff8aa0'};

// un cartouche : l'ombre dure (décalée vers le bas à droite), puis l'aplat ; o.edge = un bord net, o.tab = onglet à gauche
function cartouche(x, y, w, h, o = {}){
  const r = o.r == null ? 6 : o.r, d = o.d == null ? 4 : o.d;
  if(d){ rr(x + d, y + d, w, h, r); ctx.fillStyle = o.shadow || CART.shadow; ctx.fill(); }
  rr(x, y, w, h, r); ctx.fillStyle = o.fill || CART.night; ctx.fill();
  // v0.10.01 : l'arête du haut prend la lumière, celle du bas est à l'ombre (deux filets nets, sans dégradé)
  ctx.fillStyle = o.fill ? 'rgba(255,248,224,0.32)' : 'rgba(243,234,214,0.17)'; ctx.fillRect(x + r, y + 0.8, w - r * 2, 1.2);
  ctx.fillStyle = 'rgba(11,7,22,0.3)'; ctx.fillRect(x + r, y + h - 1.8, w - r * 2, 1.4);
  if(o.tab){ ctx.save(); rr(x, y, w, h, r); ctx.clip(); ctx.fillStyle = o.tab; ctx.fillRect(x, y, o.tabW || 5, h); ctx.restore(); }
  if(o.edge){ rr(x, y, w, h, r); ctx.strokeStyle = o.edge; ctx.lineWidth = o.lw || 2; ctx.stroke(); }
}

// une bulle de BD : blanc, trait encre, ombre dure courte ; la queue (tx, ty = sa pointe) part du bord haut ou bas
function bdBox(x, y, w, h, tx, ty, o = {}){
  const r = o.r == null ? 6 : o.r, d = o.d == null ? 3 : o.d, fill = o.fill || '#ffffff', ink = o.ink || CART.ink;
  const down = ty > y + h / 2, by = down ? y + h : y, half = o.tailW || 5;
  const bx = clamp(tx, x + r + half, x + w - r - half);
  // v0.10.01 : boîte et queue en UN seul contour (avant : deux tracés et un cache blanc, le trait était coupé à la jonction)
  const shape = o => {
    const L = x + o, T = y + o, R = L + w, B = T + h, a = bx - half + o, z = bx + half + o, px = tx + o, py = ty + o;
    ctx.beginPath(); ctx.moveTo(L + r, T);
    if(!down){ ctx.lineTo(a, T); ctx.lineTo(px, py); ctx.lineTo(z, T); }
    ctx.lineTo(R - r, T); ctx.arcTo(R, T, R, T + r, r); ctx.lineTo(R, B - r); ctx.arcTo(R, B, R - r, B, r);
    if(down){ ctx.lineTo(z, B); ctx.lineTo(px, py); ctx.lineTo(a, B); }
    ctx.lineTo(L + r, B); ctx.arcTo(L, B, L, B - r, r); ctx.lineTo(L, T + r); ctx.arcTo(L, T, L + r, T, r); ctx.closePath();
  };
  if(d){ shape(d); ctx.fillStyle = o.shadow || 'rgba(11,6,32,0.55)'; ctx.fill(); }
  const join = ctx.lineJoin; ctx.lineJoin = 'round';
  shape(0); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = o.lw || 1.5; ctx.stroke();
  ctx.lineJoin = join;
}

// le petit onglet au-dessus d'un cartouche (« Phase 2 », « Chapitre 3 »…) : le seul accent du bandeau
function cartTab(text, x, y, col){
  ctx.font = `700 12px ${FU}`;
  const w = ctx.measureText(text).width + 18;
  cartouche(x, y, w, 21, {fill:col, d:3, r:4});
  txt(text, x + w / 2, y + 15, 12, CART.ink, 700);
  return w;
}

// le grand cartouche centré des cinématiques : onglet, titre, une ou deux lignes dessous
// o = {cx, cy, title, size, col, kicker, kickerCol, sub, subCol, sub2, sub2Col, sub2A, minW, scale, drawTitle(x, base)}
function titleCard(o){
  const size = o.size || 30;
  ctx.font = `400 ${size}px ${FD}`;
  const tw = ctx.measureText(o.title).width;
  ctx.font = `500 13px ${FU}`;
  const sw = o.sub ? ctx.measureText(o.sub).width : 0, sw2 = o.sub2 ? ctx.measureText(o.sub2).width : 0;
  const w = Math.min(W - 24, Math.max(tw, sw, sw2, o.minW || 0) + 56);
  const top = o.kicker ? 20 : 14, h = top + size * 0.82 + (o.sub ? 21 : 0) + (o.sub2 ? 20 : 0) + 15;
  const x = o.cx - w / 2, y = o.cy - h / 2;
  ctx.save();
  if(o.scale != null && o.scale !== 1){ ctx.translate(o.cx, o.cy); ctx.scale(o.scale, o.scale); ctx.translate(-o.cx, -o.cy); }
  cartouche(x, y, w, h);
  if(o.kicker) cartTab(o.kicker, x + 16, y - 11, o.kickerCol || CART.sel);
  let base = y + top + size * 0.82;
  if(o.drawTitle) o.drawTitle(o.cx, base);
  else heading(o.title, o.cx, base + (o.rise || 0), size, o.col || CART.cream, 'center', false);
  if(o.sub){ base += 21; txt(o.sub, o.cx, base, 13, o.subCol || CART.soft, 500); }
  if(o.sub2){ base += 20; ctx.save(); ctx.globalAlpha *= o.sub2A == null ? 1 : o.sub2A; txt(o.sub2, o.cx, base, 13, o.sub2Col || CART.cream, 500); ctx.restore(); }
  ctx.restore();
}

// un tampon penché (« Combat ! ») : aplat jaune, texte encre, ombre dure
function stamp(text, cx, cy, size, col = CART.sel, tilt = -0.05){
  ctx.font = `400 ${size}px ${FD}`;
  const w = ctx.measureText(text).width + 34, h = size * 1.25;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
  cartouche(-w / 2, -h / 2, w, h, {fill:col, d:5, edge:CART.ink, lw:2.5});
  heading(text, 0, size * 0.32, size, CART.ink, 'center', false);
  ctx.restore();
}

// ---- le titre de la salle (et celui du chapitre, dans sa première salle)
// v0.10.01 : le nom de la salle se pose en haut à gauche ; si XELIAX commence juste derrière (2-3), il descend sous ses pieds.
// La hauteur est choisie une seule fois, à l'arrivée dans la salle.
const BANDEAU = {y:78, t:0};
function bandeauY(bw){
  if(bannerT > BANDEAU.t){
    const hx = player.x - viewX, hy = player.y - viewY;
    BANDEAU.y = hx - 12 < 16 + bw && hy - 16 < 128 && hy + player.h > 78 ? Math.min(hy + player.h + 42, H - 60) : 78;
  }
  BANDEAU.t = bannerT;
  return BANDEAU.y;
}
function drawBanner(){
  if(state !== 'play' || bannerT <= 0) return;
  const max = rIndex === 0 ? 240 : 150, t = max - bannerT, acc = CH_ACCENT[chIndex];
  if(rIndex === 0){
    const a = Math.min(clamp(t / 20, 0, 1), clamp(bannerT / 24, 0, 1));
    const k2 = clamp((t - 30) / 20, 0, 1);
    const name = chapter.name, size = 36;
    const sub2 = STORY[chIndex] || '';
    ctx.save(); ctx.globalAlpha = a;
    titleCard({cx:W / 2, cy:150, title:name, size, kicker:chName(chIndex), kickerCol:acc, sub:room.name, subCol:CART.soft,
      sub2, sub2Col:CART.cream, sub2A:k2, minW:300,
      // le nom du chapitre monte lettre par lettre (comme avant)
      drawTitle(cx, base){
        ctx.font = `400 ${size}px ${FD}`;
        const ws = [...name].map(ch => ctx.measureText(ch).width);
        let x = cx - ws.reduce((p, c) => p + c, 0) / 2;
        [...name].forEach((ch, i) => {
          const k = REDUCED ? 1 : easeOutCubic(clamp((t - 6 - i * 1.5) / 18, 0, 1));
          ctx.save(); ctx.globalAlpha = a * k;
          heading(ch, x + ws[i] / 2, base + (1 - k) * 10, size, CART.cream, 'center', false);
          ctx.restore();
          x += ws[i];
        });
      }});
    if(chIndex === 0 && !timerRunning){    // v0.10 : dans une plaquette (avant : un texte contouré, flou sur le ciel clair)
      const s = 'Le chrono démarre à ton premier mouvement';
      ctx.globalAlpha = a * k2; ctx.font = `600 12px ${FU}`; const sw = ctx.measureText(s).width + 24;
      cartouche(W / 2 - sw / 2, 214, sw, 22, HUD_PLAQUE); txt(s, W / 2, 229, 12, CART.cream, 600);
    }
    ctx.restore();
  } else {
    const inP = easeOutCubic(clamp(t / 18, 0, 1)), outP = easeInCubic(clamp(1 - bannerT / 18, 0, 1));
    ctx.font = `400 17px ${FD}`;
    const bw = Math.max(220, ctx.measureText(room.name).width + 40);
    const bx = lerp(-bw - 20, 16, inP) - outP * (bw + 40), by = bandeauY(bw);
    ctx.save();
    cartouche(bx, by, bw, 46);   // pas de barre d'accent verticale (jugée « IA ») : la couleur du chapitre reste sur le surtitre
    txt(room.label || `Salle ${roomTag()}`, bx + 18, by + 18, 11.5, acc, 700, 'left');
    heading(room.name, bx + 18, by + 38, 17, CART.cream, 'left', false);
    ctx.restore();
  }
}
