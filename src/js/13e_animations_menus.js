// =====================================================================
//  ANIMATIONS DES MENUS (v63) : des couches posées sur les menus existants.
//  Rien ici ne décide de la navigation : on regarde ce qui vient de changer
//  (page, sélection, achat, refus…) et on anime le dessin. Une touche agit
//  toujours tout de suite ; l'animation suit, courte (150 à 400 ms).
//  Animations réduites (REDUCED) : pas de rebond, pas de cascade, pas de
//  particules, compteurs posés d'emblée.
// =====================================================================
const UIA = {
  page:null, pageAt:-99,   // page affichée et image où elle est arrivée (pour la cascade des lignes)
  sel:{},                  // clé → {v, at} : valeur sélectionnée et image du dernier changement
  hl:{},                   // clé → {y, to, at} : surligneur des listes, qui glisse d'une ligne à l'autre
  no:{},                   // clé → image du dernier « non » (cadenas qui tremble)
  bank:null, gems:null,    // compteurs affichés (ils défilent vers la vraie valeur)
  buyAt:-99,               // achat d'une couleur : l'aperçu fait un tour sur lui-même
  homeSel:0, heroAt:-99,   // accueil : XELIAX saute un peu quand on change de bouton
  shakeT:0, nopeAt:-99,    // menu.shakeT qui remonte = un refus (chapitre verrouillé, démo…)
  deckSel:-1, deckDir:1, deckNope:-99,
};
const uiNow = () => frame + ALPHA;

// ---------------------------------------------------------------- v0.10.01 (fluidité) : les grands fonds
// Un dégradé peint sur tout l'écran est ce qui coûte le plus cher sans carte graphique (6 à 7 ms sur un écran de
// 2100 px, contre 0,7 ms pour une image opaque).
// Dégradé de haut en bas (de 0 à H) sur toute la largeur : une bande d'un seul pixel de large, étirée. `stops` =
// [[arrêt, couleur], …] ou trois couleurs (comme skyGradient) ; refaite seulement quand `key` ou l'échelle change
// (elle ne pèse rien : la refaire ne coûte rien non plus). opaque = faux pour un voile transparent.
const SKY_STRIPS = new Map();
toilesGardees(() => SKY_STRIPS.clear());
function skyFill(id, stops, key = '', opaque = true){
  const m = ctx.getTransform(), k = m.d, h = Math.ceil((H + 40) * k);
  let s = SKY_STRIPS.get(id);
  if(!s){ s = {c:document.createElement('canvas'), h:0, key:null}; s.g = toileCtx(s.c, {alpha:!opaque}); SKY_STRIPS.set(id, s); }
  if(s.h !== h || s.key !== key){
    if(s.h !== h){ s.c.width = 1; s.c.height = s.h = h; }
    const g = s.g, gr = g.createLinearGradient(0, 0, 0, H);
    if(Array.isArray(stops[0])) for(const [t, c] of stops) gr.addColorStop(t, c);
    else { gr.addColorStop(0, stops[0]); gr.addColorStop(0.55, stops[1]); gr.addColorStop(1, stops[2]); }
    g.setTransform(1, 0, 0, k, 0, 20 * k); g.clearRect(0, -20, 1, H + 40); g.fillStyle = gr; g.fillRect(0, -20, 1, H + 40);
    s.key = key;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.c, Math.round(m.e - 20 * k), Math.round(m.f - 20 * k), Math.ceil((W + 40) * k), h);
  ctx.restore();
}
// un fond opaque plein écran, cuit une fois (draw), avec `pad` unités de marge pour le décaler de dx, dy (parallaxe) ;
// posé au pixel près. Refait seulement si la taille de l'écran ou `key` change.
function opaqueBack(id, pad, dx, dy, draw, key = ''){ bakedBack(id, 0, -pad, W, H + pad * 2, pad, dx, dy, draw, key, true); }
// la même chose pour une bande transparente de toute la largeur (une crête) : de la hauteur y sur h unités
function stripBack(id, y, h, pad, dx, dy, draw, key = ''){ bakedBack(id, 0, y, W, h, pad, dx, dy, draw, key); }
// v0.10.01 (Firefox) : la toile o.c (contexte o.g) d'une image gardée, prête à être repeinte : à la bonne taille, vide.
// Firefox juge chaque toile : à partir de sa 10e peinture, si plus de 30 % ont surtout chargé des images neuves, il la dessine au
// processeur pour toujours (rien ne l'en fait revenir), et la poser coûte alors 6 à 30 ms à chaque image. Une image gardée est
// repeinte rarement, toujours avec du neuf : on prend donc une toile neuve après 8 peintures, jamais jugée. (Pas au milieu d'une
// série, moins d'une demi-seconde après la peinture d'avant : une animation fabriquerait des toiles sans arrêt)
const TOILE_VIE = 8, TOILE_SERIE = 30;
function toilePrete(o, cw, ch, opaque = false){
  const serie = Math.abs(frame - o.f) < TOILE_SERIE; o.f = frame;
  if(!o.c || (o.n = (o.n || 0) + 1) > TOILE_VIE && !serie){
    if(o.c) o.c.width = o.c.height = 0;   // rend la mémoire tout de suite
    o.c = document.createElement('canvas'); o.c.width = cw; o.c.height = ch; o.g = toileCtx(o.c, {alpha:!opaque}); o.n = 1;
  } else if(o.c.width !== cw || o.c.height !== ch){ o.c.width = cw; o.c.height = ch; }
  else { o.g.setTransform(1, 0, 0, 1, 0, 0); o.g.clearRect(0, 0, cw, ch); }
}
// le cas général : le rectangle x, y, w, h (plus `pad` de chaque côté)
const BAKED_BACKS = new Map();
toilesGardees(() => BAKED_BACKS.clear());
function bakedFree(id){ const B = BAKED_BACKS.get(id); if(B){ B.c.width = B.c.height = 0; BAKED_BACKS.delete(id); } }   // rend la mémoire (un écran vu une fois)
function bakedBack(id, x, y, w, h, pad, dx, dy, draw, key = '', opaque = false){
  const m = ctx.getTransform(), k = m.a, x0 = Math.floor((x - pad) * k), y0 = Math.floor(y * k), cw = Math.ceil((x + w + pad) * k) - x0, ch = Math.ceil((y + h) * k) - y0;
  let B = BAKED_BACKS.get(id);
  if(!B){ B = {c:null, key:null}; BAKED_BACKS.set(id, B); }
  if(!B.c || B.c.width !== cw || B.c.height !== ch || B.key !== key){
    toilePrete(B, cw, ch, opaque);
    const prev = ctx;
    ctx = B.g; ctx.setTransform(k, 0, 0, k, -x0, -y0); ctx.globalAlpha = 1;
    try{ ctx.save(); draw(); ctx.restore(); }
    finally{ ctx = prev; }
    B.key = key;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(B.c, Math.round(m.e + dx * k) + x0, Math.round(m.f + dy * k) + y0);
  ctx.restore();
}

// rebond amorti : 1 au départ, gonfle puis se pose (~0,5 s) ; amp = 0,08 → environ +5 %
function uiBoing(t, amp = 0.08){
  if(REDUCED || t < 0 || t >= 40) return 1;
  return 1 + amp * Math.exp(-t / 7) * Math.sin(t * 0.42);
}
// âge (en images) de la valeur sélectionnée sous la clé `key` (le premier appel ne fait pas rebondir)
function uiSelAge(key, v){
  let s = UIA.sel[key];
  if(!s) s = UIA.sel[key] = {v, at:-99};
  else if(s.v !== v){ s.v = v; s.at = frame; }
  return uiNow() - s.at;
}
// cascade : la ligne j de la page `page` apparaît un peu après la précédente (0 → 1)
function uiIn(j, page, gap = 2.2, dur = 13){
  if(REDUCED || page !== menu.page) return 1;
  return clamp((uiNow() - UIA.pageAt - 1 - j * gap) / dur, 0, 1);
}
// même chose pour les écrans pause / résultats, d'après stateT
function uiInState(j, delay = 4, gap = 3, dur = 12){
  if(REDUCED) return 1;
  return clamp((stateT + ALPHA - delay - j * gap) / dur, 0, 1);
}
// applique une entrée en cascade : fondu + petit glissement (à placer entre ctx.save() et ctx.restore())
function uiSlideIn(k, dx = 22, dy = 0){
  if(k >= 1) return;
  const e = easeOutCubic(k);
  ctx.globalAlpha *= k; ctx.translate((1 - e) * dx, (1 - e) * dy);
}
// un « non » : le cadenas `key` tremble (décalage x qui s'amortit en ~0,35 s)
function uiNo(key){ UIA.no[key] = frame; }
function uiShakeX(key, amp = 4){
  const at = UIA.no[key];
  if(at === undefined || REDUCED) return 0;
  const t = uiNow() - at;
  return t > 22 ? 0 : Math.sin(t * 1.9) * amp * (1 - t / 22);
}
// le surligneur d'une liste glisse vers la ligne choisie (indépendant de la fréquence d'affichage)
function uiHl(key, to){
  const now = uiNow();
  let h = UIA.hl[key];
  if(!h || REDUCED || now - UIA.pageAt < 1){ h = UIA.hl[key] = {y:to, at:now}; return to; }
  const dt = clamp(now - h.at, 0, 4); h.at = now;
  h.y += (to - h.y) * (1 - Math.pow(0.55, dt));
  if(Math.abs(to - h.y) < 0.2) h.y = to;
  return h.y;
}
// un compteur qui défile vers sa valeur (pièces, gemmes)
function uiRoll(v, to){
  if(v === null || REDUCED) return to;
  const d = to - v;
  return Math.abs(d) < 0.6 ? to : v + d * 0.2 + Math.sign(d) * 0.4;
}
// petit saut de XELIAX à l'accueil quand on navigue (px vers le haut)
function uiHeroHop(){
  if(REDUCED) return 0;
  const k = (uiNow() - UIA.heroAt) / 16;
  return k >= 0 && k < 1 ? Math.sin(k * Math.PI) * 7 : 0;
}

// ---------------------------------------------------------------- appelée à chaque image par updateMenu
function updateMenuAnims(){
  if(menu.page !== UIA.page){
    UIA.page = menu.page; UIA.pageAt = frame;
    if(menu.page === 'look'){ UIA.bank = 0; UIA.gems = 0; }   // en arrivant dans la boutique, les compteurs défilent depuis 0
  }
  UIA.bank = uiRoll(UIA.bank, save.bank || 0);
  UIA.gems = uiRoll(UIA.gems, gemCount());
  // accueil : XELIAX réagit quand on passe d'un bouton à l'autre
  if(menu.sel.home !== UIA.homeSel){
    UIA.homeSel = menu.sel.home;
    if(menu.page === 'home' && !REDUCED){ UIA.heroAt = frame; homeHero.wobV += 0.28; }
  }
  // menu.shakeT qui remonte = un refus : on le note pour les cadenas et les cartes
  if(menu.shakeT > UIA.shakeT) UIA.nopeAt = frame;
  UIA.shakeT = menu.shakeT;
}

// ---------------------------------------------------------------- boutique : achat (tour sur lui-même + étincelles) et refus (cadenas)
// on enveloppe buySkin / lookClick sans toucher à leur logique
{
  const buy0 = buySkin, click0 = lookClick;
  buySkin = function(s){
    const was = skinOpen(s), r = buy0(s);
    if(!was && skinOpen(s)){ UIA.buyAt = frame; if(!REDUCED) menuFx(196, 236, 28); }
    else if(r && !skinOpen(s)){ uiNo('skin' + SKINS.indexOf(s)); uiNo('preview'); }   // pas assez de pièces
    return r;
  };
  lookClick = function(j){
    const s = SKINS[j], was = s && skinOpen(s), r = click0(j);
    if(s && !was && !skinOpen(s)){ uiNo('skin' + j); uiNo('preview'); }
    return r;
  };
}
// l'aperçu de la boutique : tour sur lui-même après un achat (échelle x = cosinus), petit rebond au changement de couleur
function uiLookPreview(px, py){
  const pop = uiBoing(uiSelAge('look', menu.sel.look), 0.07);
  let sx = pop;
  const k = (uiNow() - UIA.buyAt) / 30;
  if(!REDUCED && k >= 0 && k < 1){
    sx *= Math.cos(easeOutCubic(k) * TAU);
    // passe 2 : plus d'anneau qui s'élargit ; six miettes qui sautent de l'estrade (même calcul que les confettis
    // du tampon de fin de chapitre, drawClearStamp)
    const u = k * 30;
    ctx.save(); ctx.globalAlpha *= clamp((30 - u) / 12, 0, 1); ctx.fillStyle = PAL.mie;
    for(let i = 0; i < 6; i++){
      const a = -Math.PI / 2 + (hash(i * 7 + 3) - 0.5) * 2.6, sp = 2.2 + hash(i * 13 + 1) * 3.4;
      const mx = px + (hash(i * 5) - 0.5) * 90 + Math.cos(a) * sp * u * 1.2, my = py - 4 + Math.sin(a) * sp * u * 1.1 + 0.09 * u * u;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(u * 0.15 * (hash(i) - 0.5) * 4 + i); ctx.fillRect(-2, -2, 4, 4); ctx.restore();
    }
    ctx.restore();
  }
  ctx.translate(px + uiShakeX('preview', 3), py); ctx.scale(sx, pop); ctx.translate(-px, -py);
}

// ---------------------------------------------------------------- écran de résultats : trois étoiles qui « pop »
// chapitre fini sous le temps demandé (Temps), toutes les pièces, gemme secrète : les trois étoiles du badge « Complété » des cartes. Manquée : en creux
function drawClearStar(i, x, y){
  const t = stateT + ALPHA - 46 - i * 9;   // elles arrivent quand les compteurs ont fini (animations réduites : posées sans rebond)
  if(t <= 0) return;
  const on = i === 0 ? etoileTemps(chIndex, clearInfo.time) : (i === 1 ? clearInfo.coins >= clearInfo.total && clearInfo.total > 0 : clearInfo.gem);
  const s = REDUCED ? 1 : easeOutBack(clamp(t / 12, 0, 1)), rot = -Math.PI / 2 + (REDUCED ? 0 : (1 - s) * 2.4);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if(on){ ctx.fillStyle = PAL.croute; star(0, 1.5, 8, rot); ctx.fillStyle = PAL.jaune; star(0, 0, 8, rot); }
  else { ctx.fillStyle = 'rgba(11,5,16,0.4)'; star(0, 0, 8, rot); }
  ctx.restore();
}
// v0.10.01 : les trois étoiles d'un coup : un halo doré s'allume derrière le panneau quand la dernière se pose, puis respire,
// et des éclats courent sur son bord. La lueur est peinte une fois, puis posée
function troisEtoiles(){ return !!clearInfo && !clearInfo.bonus && etoileTemps(chIndex, clearInfo.time) && clearInfo.gem && clearInfo.total > 0 && clearInfo.coins >= clearInfo.total; }
function haloOr(x, y, w, h){
  if(!troisEtoiles()) return;
  const t = stateT + ALPHA - 70; if(t <= 0) return;
  const k = REDUCED ? 1 : easeOutCubic(clamp(t / 24, 0, 1)), cx = x + w / 2, cy = y + h / 2, eclair = REDUCED ? 0 : Math.max(0, 1 - t / 40);
  ctx.save(); ctx.globalAlpha *= k * (REDUCED ? 0.9 : 0.8 + 0.16 * Math.sin(t * 0.05)) + eclair * 0.04;
  objSpr('haloOr', cx, cy, [-w / 2 - 44, -h / 2 - 44, w + 88, h + 88], () => {
    const S = ctx.getTransform().a;
    ctx.fillStyle = '#ffd54a'; ctx.shadowColor = 'rgba(255,196,60,0.95)';
    for(const f of [40, 40, 24, 12]){ ctx.shadowBlur = f * S; rr(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 9); ctx.fill(); }
    ctx.shadowBlur = 0; rr(-w / 2 - 3, -h / 2 - 3, w + 6, h + 10, 10); ctx.fillStyle = '#ffd54a'; ctx.fill();
  });
  ctx.restore();
  if(REDUCED) return;
  ctx.fillStyle = '#fff6cf';
  for(let i = 0; i < 10; i++){   // des éclats sur le bord, l'un après l'autre
    const u = ((t + i * 13) % 130) / 130, tour = Math.floor((t + i * 13) / 130); if(u > 0.4) continue;
    let q = hash(i * 7 + tour * 11) * 2 * (w + h), px, py;
    if(q < w){ px = x + q; py = y - 5; } else if((q -= w) < h){ px = x + w + 5; py = y + q; } else if((q -= h) < w){ px = x + q; py = y + h + 9; } else { px = x - 5; py = y + q - w; }
    star(px, py, 6 * Math.sin(u / 0.4 * Math.PI), -Math.PI / 2);
  }
}
// une étiquette (« Record », « Toutes les pièces ») qui apparaît en rebondissant
const TAG_AT = {'Record':50, 'Toutes les pièces':60, 'Médaille d\'or':55};
function uiTagPop(tag, cx, cy){
  const t = stateT + ALPHA - (TAG_AT[tag] || 0);
  const s = REDUCED ? 1 : easeOutBack(clamp(t / 10, 0, 1));
  ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
}

// (passe 2, B4 : les pétales qui flottaient sur l'accueil, drawMenuAmbient, sont retirés : de l'animation pour remplir)

// ---------------------------------------------------------------- les cartes des chapitres (HTML) : entrée, carte choisie, refus
const deckCan = el => !REDUCED && el && typeof el.animate === 'function';
// la page des chapitres apparaît : les cartes montent en s'agrandissant, le bouton JOUER rebondit
function deckEnterAnim(){
  if(!deckCan(deck.deckEl)) return;
  const back = 'cubic-bezier(.2,1.35,.4,1)';
  deck.deckEl.animate([{transform:'translateY(16px) scale(.92)', opacity:0}, {transform:'none', opacity:1}], {duration:360, easing:back});
  deck.head.animate([{transform:'translateY(-10px)', opacity:0}, {transform:'none', opacity:1}], {duration:300, easing:'ease-out'});
  deck.play.animate([{transform:'translateX(-50%) scale(.6)', opacity:0}, {transform:'translateX(-50%) scale(1)', opacity:1}], {duration:340, delay:110, easing:back, fill:'backwards'});
}
// la carte choisie se penche dans le sens du mouvement et rebondit ; renvoie [échelle, inclinaison en degrés]
const DECK_POP = [1, 0];   // réutilisé à chaque appel (pas de tableau créé par image)
function deckCardPop(c){
  DECK_POP[0] = 1; DECK_POP[1] = 0;
  if(REDUCED || c.i !== menuSel) return DECK_POP;
  const t = uiSelAge('deck', menuSel);
  if(t >= 40) return DECK_POP;
  DECK_POP[0] = uiBoing(t, 0.07); DECK_POP[1] = -UIA.deckDir * 4.5 * Math.exp(-t / 6) * Math.cos(t * 0.38);
  return DECK_POP;
}
// appelée par syncDeck à chaque image (seulement des événements : aucun style écrit si rien ne change)
function deckAnims(){
  if(menuSel !== UIA.deckSel){
    const a = appIndex(UIA.deckSel), b = appIndex(menuSel);
    UIA.deckDir = a < 0 || b === a ? UIA.deckDir : Math.sign(b - a);
    if(UIA.deckSel >= 0 && deckCan(deck.play))
      deck.play.animate([{transform:'translateX(-50%) scale(1)'}, {transform:'translateX(-50%) scale(1.09)'}, {transform:'translateX(-50%) scale(1)'}], {duration:260, easing:'ease-out'});
    UIA.deckSel = menuSel;
  }
  // chapitre verrouillé : le badge de la carte et le bouton secouent la tête
  if(UIA.nopeAt !== UIA.deckNope && frame - UIA.nopeAt < 3){
    UIA.deckNope = UIA.nopeAt;
    const c = deck.cards.find(q => q.i === menuSel), no = [0, -6, 6, -4, 4, -2, 0];
    if(c && deckCan(c.badge)) c.badge.animate(no.map(x => ({transform:`translateX(${x}px) rotate(${x * 2}deg)`})), {duration:360, easing:'ease-out'});
    if(deckCan(deck.play)) deck.play.animate(no.map(x => ({transform:`translateX(calc(-50% + ${x}px))`})), {duration:360, easing:'ease-out'});
  }
}
