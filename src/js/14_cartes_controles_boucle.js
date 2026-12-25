// =====================================================================
//  CHAPTER DECK: the chapters as a 3D stack of cards (HTML + CSS 3D), laid
//  over the canvas. menu.scroll (shared with the keyboard and the wheel)
//  drives it; every frame each card gets its transform from its distance
//  to the centre, so dragging, flinging and snapping all stay smooth.
// =====================================================================
const deck = {root:document.getElementById('chapters'), cards:[], on:false, drag:null, k:1, built:false};
const DECK_GAP = 118;       // first neighbour, then the stack tightens
function deckEl(tag, cls, parent, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text) e.textContent = text; if(parent) parent.appendChild(e); return e; }
function buildDeck(){
  const st = deck.root.querySelector('.stage');
  deck.glow = deckEl('div', 'glow', st);
  deck.back = deckEl('button', 'back', st, 'Accueil'); deck.back.tabIndex = -1;
  deck.head = deckEl('div', 'head', st);
  deckEl('b', '', deck.head, 'Chapitres'); deck.season = deckEl('span', '', deck.head);
  deck.deckEl = deckEl('div', 'deck', st);
  for(const i of ALL_MAIN){
    const c = deckEl('div', 'card', deck.deckEl);
    const cv = deckEl('canvas', '', c);
    const badge = deckEl('div', 'badge', c);
    const body = deckEl('div', 'body', c);
    const kick = deckEl('div', 'kick', body), name = deckEl('div', 'name', body, CHAPTERS[i].name), tag = deckEl('div', 'tag', body, tagline(i));
    const stat = deckEl('div', 'stat', c), shade = deckEl('div', 'shade', c), ring = deckEl('div', 'ring', c);
    c.style.setProperty('--c', CH_ACCENT[i]); kick.style.color = CH_ACCENT[i];
    deck.cards.push({i, el:c, cv, g:toileCtx(cv), badge, kick, name, tag, stat, shade, painted:-99, key:'', fit:false});
  }
  deck.play = deckEl('button', 'play', st, 'Jouer'); deck.play.tabIndex = -1;
  deck.hint = deckEl('div', 'hint', st);   // rempli par syncDeck (deckHint) : des touches dessinées en <kbd>
  deck.back.addEventListener('click', () => { if(deckLive()){ goBack(); canvas.focus({preventScroll:true}); } });
  deck.play.addEventListener('click', () => { if(deckLive()){ playChapter(menuSel); canvas.focus({preventScroll:true}); } });
  const D = deck.deckEl;
  D.addEventListener('pointerdown', ev => {
    if(!deckLive()) return;
    initAudio();
    try{ D.setPointerCapture(ev.pointerId); }catch(e){}
    deck.drag = {x0:ev.clientX, s0:menu.scroll, lx:ev.clientX, v:0, moved:false, card:ev.target.closest('.card')};
    ev.preventDefault();
  });
  D.addEventListener('pointermove', ev => {
    const d = deck.drag; if(!d) return;
    const dx = (ev.clientX - d.x0) / deck.k;
    if(Math.abs(dx) > 6 && !d.moved){ d.moved = true; D.classList.add('drag'); menu.drag = {moved:true}; }
    if(d.moved){
      menu.scroll = d.s0 - dx * APP.step / DECK_GAP;
      d.v = d.v * 0.6 + ((ev.clientX - d.lx) / deck.k) * APP.step / DECK_GAP * 0.4; d.lx = ev.clientX;
      const k = nearestApp(menu.scroll);
      if(MAIN_CH[k] !== menuSel) selectApp(MAIN_CH[k], true);
    }
  });
  const end = ev => {
    const d = deck.drag; deck.drag = null; menu.drag = null; D.classList.remove('drag');
    if(!d) return;
    if(d.moved){ selectApp(MAIN_CH[nearestApp(menu.scroll - d.v * 7)], true); return; }   // fling, then snap to the nearest card
    if(ev.type === 'pointercancel' || !d.card) return;
    const c = deck.cards.find(q => q.el === d.card);
    if(!c) return;
    if(c.i === menuSel) playChapter(c.i); else selectApp(c.i);        // a side card glides to the middle
    canvas.focus({preventScroll:true});
  };
  D.addEventListener('pointerup', end);
  D.addEventListener('pointercancel', end);
  deck.root.addEventListener('wheel', ev => { ev.preventDefault(); if(deckLive()) menuWheel(Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY); }, {passive:false});
  deck.built = true;
}
// ---- admin login (debugging): the right password turns the creator mode on, which opens everything
// seule l'empreinte SHA-256 du mot de passe est dans le code (le jeu est public sur GitHub) : on ne peut pas le relire
const ADMIN_HASH = '65cf22b6594847b82dc8e3c727acf437591ede261850fc06575e5d4da8a20864';
async function sha256hex(t){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const adminEl = document.getElementById('admin'), adminInput = adminEl.querySelector('input'), adminErr = adminEl.querySelector('.err');
let adminOpen = false;
// passe 2 (lot F) : la boîte est en unités du jeu (640 × 360) et mise à l'échelle du canvas comme la page Chapitres
// (zoom, pour un texte net) : elle garde la même taille par rapport au jeu à 1280 × 720 comme à 1920 × 1080
function placeAdmin(){
  const r = canvas.getBoundingClientRect();
  Object.assign(adminEl.style, {left:r.left + 'px', top:r.top + 'px', width:r.width + 'px', height:r.height + 'px'});
  adminEl.querySelector('.box').style.zoom = r.width / W;
}
window.addEventListener('resize', () => { if(adminOpen) placeAdmin(); });
function openAdmin(){
  placeAdmin();
  adminEl.classList.add('on'); adminOpen = true; adminErr.textContent = ''; adminInput.value = '';
  setTimeout(() => adminInput.focus(), 30);
}
function closeAdmin(){ adminEl.classList.remove('on'); adminOpen = false; canvas.focus({preventScroll:true}); }
// no <form>: a sandboxed page may block form submission, so Enter and the button call this directly
async function adminTry(){
  let good = false;
  try{ good = await sha256hex(adminInput.value) === ADMIN_HASH; }catch(e){}
  if(good){
    SET.creatorFound = true; setSetting('creator', true);
    closeAdmin(); showToast('Admin connecté : tout est débloqué', 140); SFX.power();
  } else { adminErr.textContent = 'Mot de passe incorrect'; adminInput.select(); SFX.hurt(); }
}
adminEl.querySelector('.ok').addEventListener('click', adminTry);
adminEl.querySelector('.no').addEventListener('click', closeAdmin);
adminInput.addEventListener('keydown', ev => {
  ev.stopPropagation();
  if(ev.key === 'Enter'){ ev.preventDefault(); adminTry(); }
  else if(ev.key === 'Escape'){ ev.preventDefault(); closeAdmin(); }
});
const deckLive = () => state === 'title' && menu.page === 'chapters' && menu.t >= 1 && fade < 0.3 && !menu.reveal && !menu.or;   // v55 : caché pendant la révélation de la saison 2
// v54 : on ne relit la taille de l'écran qu'au besoin (la relire à chaque image forçait le navigateur à tout recalculer)
// les cartes sont des toiles de la page : elles restent en place, on les repeint
toilesGardees(() => { for(const c of deck.cards){ c.painted = -99; if(TOILES.cpu){ const n = c.cv.cloneNode(); c.cv.replaceWith(n); c.cv = n; c.g = toileCtx(n); } } });
function placeDeck(){
  if(deck.placed && deck.canvasW === canvas.width) return;
  deck.canvasW = canvas.width;
  const r = canvas.getBoundingClientRect();
  const s = deck.root.style;
  s.left = r.left + 'px'; s.top = r.top + 'px'; s.width = r.width + 'px'; s.height = r.height + 'px';
  const k = r.width / W;
  if(Math.abs(k - deck.k) > 1e-4 || !deck.placed){
    deck.k = k;
    // zoom (et non transform: scale) : le navigateur redessine le texte des cartes à la bonne taille, sans flou
    deck.root.querySelector('.stage').style.zoom = k;
    const px = Math.round(136 * k * Math.min(window.devicePixelRatio || 1, 3) * 1.15);   // v62 : jusqu’à 3 (téléphones)
    for(const c of deck.cards){ c.cv.width = px; c.cv.height = Math.round(px * 108 / 136); c.painted = -99; }
  }
  deck.placed = true;
}
// n'écrire un style ou un texte que s'il change (chaque écriture coûte un recalcul de la page)
function setCss(el, prop, v){ const m = el.__css || (el.__css = {}); if(m[prop] !== v){ m[prop] = v; el.style[prop] = v; } }
function setText(el, v){ if(el.textContent !== v) el.textContent = v; }
// the card art reuses the app-icon drawings: point the drawing helpers at the card's canvas for a moment
function paintCard(c){
  const g = c.g, k = c.cv.width / 136, prev = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.cv.width, c.cv.height);
  ctx = g;
  try{ g.setTransform(k * 1.36, 0, 0, k * 1.36, 0, -14 * k); appArt(c.i); }
  finally{ ctx = prev; }
  c.painted = frame;
}
// v63 : un titre trop long pour la carte (« Le Ciel Renversé ») est rapetissé jusqu'à tenir sur sa ligne, au lieu d'être
// coupé par « … ». Mesuré une seule fois par carte, quand les polices sont chargées et la carte affichée.
function fitCardName(c){
  if(document.fonts && document.fonts.status !== 'loaded') return;
  const el = c.name, room = el.clientWidth;
  if(!room) return;
  c.fit = true;
  if(el.scrollWidth > room + 0.5) el.style.fontSize = Math.max(10, 15 * room / el.scrollWidth - 0.2).toFixed(2) + 'px';
}
// v64 : petites icônes en SVG (une seule couleur : celle du texte) à la place des emojis cadenas, étoile et gemme des cartes
const CARD_SVG = (vb, d) => `<svg viewBox="${vb}" aria-hidden="true" style="width:1.05em;height:1.05em;vertical-align:-0.17em;margin-left:0.25em">${d}</svg>`;
const CARD_IC = {
  lock:CARD_SVG('0 0 20 24', '<path d="M5.5 11V7.5a4.5 4.5 0 0 1 9 0V11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="1.5" y="10" width="17" height="13" rx="3.5" fill="currentColor"/>'),
  star:CARD_SVG('-10 -10 20 20', '<path d="M0-10L2.7-2.7L10 0L2.7 2.7L0 10L-2.7 2.7L-10 0L-2.7-2.7Z" fill="currentColor"/>'),
  // la gemme du jeu, taillée : couronne claire, trois facettes dessous (elle dit « gemme trouvée » : elle a sa vraie couleur)
  gem:CARD_SVG('-10 -10 20 20', '<path d="M-8.5-2.5L-4.5-8H4.5L8.5-2.5L0 9Z" fill="#0f5f86" stroke="#0f5f86" stroke-width="2" stroke-linejoin="round"/><path d="M-8.5-2.5L-4.5-8L-3-2.5Z" fill="#8fe6ff"/><path d="M-4.5-8H4.5L3-2.5H-3Z" fill="#d8f8ff"/><path d="M4.5-8L8.5-2.5H3Z" fill="#6fd0f2"/><path d="M-8.5-2.5H-3L0 9Z" fill="#55c4ec"/><path d="M-3-2.5H3L0 9Z" fill="#86defa"/><path d="M3-2.5H8.5L0 9Z" fill="#2f9cc9"/>')
};
function cardInfo(i){
  const ch = CHAPTERS[i], locked = !isUnlocked(i), best = save.bestCh[i];
  const notInDemo = demoOn() && (ch.bonus || ch.season === 2 || i > 1);
  const plusTard = s1On() && (ch.bonus || ch.season === 2);   // --saison1 : annoncée, pas encore ouverte
  // badge = [texte, classe, icônes] : une étoile = fini à temps, une pour toutes les pièces, une pour la gemme
  const rapide = etoileTemps(i, best);
  const badge = locked ? [notInDemo ? 'Démo' : plusTard ? 'Bientôt' : 'Verrouillé', '', CARD_IC.lock] : best != null ? ['Complété', rapide || save.allCoins[i] || save.gems[i] ? 'done all' : 'done', (rapide ? CARD_IC.star : '') + (save.allCoins[i] ? CARD_IC.star : '') + (save.gems[i] ? CARD_IC.star : '')] : isNewApp(i) ? ['Nouveau', 'new', ''] : ['Débloqué', '', ''];
  const kick = ch.season === 2 ? `Saison 2, chapitre ${ch.num}` : `Saison 1, chapitre ${i + 1}`;   // passe 2 : en casse normale
  const stat = locked ? (notInDemo ? 'Pas dans la démo' : plusTard ? 'Pas encore ouvert' : 'Finis le chapitre d\'avant')
    : `${ch.rooms.length} salles, ${best != null ? 'record ' + fmt(best) : 'pas de record'}${ch.starTime && !rapide ? `, étoile sous ${tempsCourt(ch.starTime)}` : ''}`;
  return {locked, badge, kick, stat, gem:!locked && !!save.gems[i], trois:rapide && !!save.gems[i] && !!(save.allCoins && save.allCoins[i])};
}
// passe 2 (lot F) : l'aide du bas de la page Chapitres en touches dessinées (<kbd>, même rendu que keycap) séparées par
// des espaces. Le « : » après les touches n'est lu que par les lecteurs d'écran (classe .lu) : « A : jouer ».
// Textes écrits par le jeu (pas par le joueur) : innerHTML sans risque.
function deckKey(label){
  if(label[0] !== '@') return `<kbd>${label}</kbd>`;
  const c = label.slice(1), face = PAD_FACE[c], ps = PAD.kind === 'ps';
  if(!face) return `<kbd>${padName(c)}</kbd>`;                                   // gâchettes : une touche crème avec leur nom
  return ps ? `<kbd class="pad ps" style="color:${face[1]}">${padName(c)}</kbd>`  // PlayStation : le nom du symbole, en couleur
    : `<kbd class="pad" style="background:${face[0]}">${padName(c)}</kbd>`;        // Xbox : la lettre sur sa couleur
}
function deckHint(){
  const item = (keys, label) => `<span class="it">${keys.map(deckKey).join('')}<span class="lu"> :</span> ${label}</span>`;
  const s2 = s2Visible();
  return PAD.on ? item(['◀', '▶'], 'choisir') + (s2 ? item(['@lb', '@rb'], 'saison') : '') + item(['@a'], 'jouer') + item(['@b'], 'retour')
    : item(['◀', '▶'], 'choisir') + (s2 ? item(['S'], 'saison') : '') + item(['Espace'], 'jouer') + item(['Échap'], 'retour');
}
// v0.10.01 : au démarrage (13h), la page est posée quelques images, invisible, pour que le navigateur ait déjà tout peint une fois
function deckPrep(on){ if(on) deck.prep = deck.prep || 1; else deck.prep = 0; if(deck.built) deck.root.classList.toggle('prep', on); if(on) syncDeck(); }
function syncDeck(){
  const show = deckLive();
  if(show && !deck.built) buildDeck();
  if(show !== deck.on){ deck.on = show; deck.root.classList.toggle('on', show); deck.root.setAttribute('aria-hidden', show ? 'false' : 'true'); if(!show && deck.drag){ deck.drag = null; menu.drag = null; } if(show) deckEnterAnim(); }   // v63 : entrée animée (13e)
  if(!show && !deck.prep) return;
  placeDeck();
  const acc = CH_ACCENT[menuSel];
  if(deck.accent !== acc){ deck.accent = acc; deck.root.style.setProperty('--accent', acc); }
  setText(deck.season, seasonOf(menuSel) === 2 ? 'Saison 2, la pie voleuse' : 'Saison 1, la ficelle disparue');
  // v63 : à la manette, les noms de ses boutons ; passe 2 (lot F) : des touches dessinées, comme sur les autres pages
  const h = deckHint();
  if(deck.hintKey !== h){ deck.hintKey = h; deck.hint.innerHTML = h; }
  deck.head.classList.toggle('dim', toast.t > 0);
  let paints = 0, vig = 0;
  if(deck.pw !== vigPouvoirs()){ deck.pw = vigPouvoirs(); for(const c of deck.cards) c.painted = -99; }   // un pouvoir reçu apparaît sur sa carte
  // v54 : au plus 3 cartes redessinées par image (sinon à-coup quand la page s'ouvre)
  for(const c of deck.cards){
    const k = appIndex(c.i), d = (appPos(k) - menu.scroll) / APP.step, a = Math.abs(d), sg = Math.sign(d), n = Math.min(a, 1);
    if(k < 0 || a > 3.4){ setCss(c.el, 'visibility', 'hidden'); continue; }
    setCss(c.el, 'visibility', 'visible');
    let x = sg * (n * DECK_GAP + Math.max(0, a - 1) * 74);
    if(c.i === menuSel && menu.shakeT > 0) x += Math.sin(menu.shakeT * 1.7) * menu.shakeT * 0.5;
    const z = -n * 100 - Math.max(0, a - 1) * 70;
    const ry = -sg * n * 25;
    const [pop, rz] = deckCardPop(c);   // v63 : la carte choisie se penche et rebondit (13e)
    // v63 (menus) : plus de « respiration » continue de la carte choisie : son seul signal est le bord jaune (+ le rebond au changement)
    const sc = (1.1 * (1 - n) + 0.85 * n - Math.max(0, a - 1) * 0.04) * pop;
    setCss(c.el, 'transform', `translateX(${x.toFixed(2)}px) translateZ(${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`);
    setCss(c.el, 'opacity', clamp(3.2 - a, 0, 1).toFixed(3));   // v0.10.01 : des cartes opaques, l'une sur l'autre (avant : on lisait à travers)
    setCss(c.el, 'zIndex', String(100 - Math.round(a * 10)));
    setCss(c.shade, 'opacity', (0.5 * n + 0.16 * clamp(a - 1, 0, 1)).toFixed(3));   // plus loin de la lampe, plus à l'ombre
    c.el.classList.toggle('active', c.i === menuSel && a < 0.5);
    if(!c.fit) fitCardName(c);
    const info = cardInfo(c.i), key = info.badge.join('') + info.stat + info.locked + info.gem;
    if(key !== c.key){   // textes écrits par le jeu (pas par le joueur) : innerHTML sans risque
      c.key = key; c.badge.innerHTML = info.badge[0] + info.badge[2]; c.badge.className = 'badge ' + info.badge[1];
      c.kick.textContent = info.kick; c.stat.innerHTML = info.stat + (info.gem ? CARD_IC.gem : ''); c.el.classList.toggle('locked', info.locked); c.el.classList.toggle('trois', !info.locked && info.trois);
    }
    setText(c.tag, tagline(c.i));   // v54 : la phrase change quand le pouvoir du monde est reçu
    // v54 : la carte du milieu est redessinée 1 image sur 3, ses voisines 1 sur 8, les autres presque jamais
    // v0.10.01 : une image où rien ne bouge n'est peinte qu'une fois (petits PC : aucune ne l'est plus d'une fois)
    if(c.painted >= 0 && (LITE || !vigAnime(c.i))) continue;
    if(frame - c.painted >= (a < 0.5 ? 3 : a < 1.5 ? 8 : 30) && (paints < 3 || a < 0.5)){
      if(vigManque(c.i, c.cv.width / 1.36) && vig++) continue;   // un seul décor neuf par image (13i_vignettes.js)
      paintCard(c); paints++;
    }
  }
  deckAnims();   // v63 : JOUER rebondit au changement de carte, le badge secoue la tête sur un refus (13e)
  const locked = !isUnlocked(menuSel);
  deck.play.classList.toggle('locked', locked);
  setText(deck.play, locked ? cardInfo(menuSel).badge[0] : 'Jouer');
}
window.addEventListener('resize', () => { deck.placed = false; });

// numéro de version, discret, en bas à gauche des menus
function drawVersion(){
  if(!VERSION || menu.page === 'chapters') return;   // v0.10 : pas sur la page Chapitres (gris sur l'herbe : illisible)
  ctx.save();   // passe 2 : texte désactivé (PAL.texte3) plein, au lieu d'un lilas à 55 %
  txt(VERSION + (DEMO ? (SET.creator ? ', démo (admin : tout ouvert)' : ', démo') : ''), 8, H - 8, 10, PAL.texte3, 600, 'left');
  ctx.restore();
}
// v63 (vitesse) : une couche dessinée dans un canvas hors écran de la taille du canvas du jeu, refaite seulement quand
// sa clé change. v0.10.01 : seulement pour une image FIGÉE. Une couche repeinte à chaque étape finissait au processeur dans
// Firefox, pour toute la partie (voir toilePrete, 13e) : 13 images par seconde sur la page des chapitres et 50 en pause,
// même avec une bonne carte graphique ; ce qui bouge est dessiné tout droit. draw() dessine comme d'habitude (ctx est
// redirigé vers la couche, avec la même transformation) ; la couche est ensuite posée d'un seul drawImage, avec
// l'opacité et la découpe en cours. Deux couches au plus : « monde » (jeu sous un écran d'interface, monde derrière les
// cartes des chapitres) et « accueil » (le ciel de l'accueil et des pages du menu).
const LAYERS = new Map();
toilesGardees(() => LAYERS.clear());
// s < 1 (v0.10.01, petits PC) : le calque est peint en plus petit (s × la taille du canvas), puis agrandi
function cachedLayer(name, key, draw, s = 1){
  const m0 = ctx.getTransform(), m = s === 1 ? m0 : new DOMMatrix([m0.a * s, m0.b * s, m0.c * s, m0.d * s, m0.e * s, m0.f * s]);
  const cw = Math.ceil(canvas.width * s), ch = Math.ceil(canvas.height * s);
  let L = LAYERS.get(name);
  if(!L){ L = {c:null, k:null}; LAYERS.set(name, L); }
  const k = `${key}|${m.a},${m.b},${m.c},${m.d},${m.e},${m.f}|${cw}x${ch}`;
  if(L.k !== k){
    toilePrete(L, cw, ch);   // (13e)
    const prev = ctx;
    ctx = L.g; ctx.setTransform(m); ctx.globalAlpha = 1;
    try{ ctx.save(); draw(); ctx.restore(); }
    finally{ ctx = prev; }
    L.k = k;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if(s === 1) ctx.drawImage(L.c, 0, 0); else ctx.drawImage(L.c, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}
// le jeu sous la pause, le game over, les résultats ou la victoire : le monde est arrêté (seuls les particules et les
// pétales bougent encore) ; on le redessine pendant que le voile s'installe (16 étapes, comme en jeu : sans couche), puis on
// le garde tel quel.
// Avant, tout le décor était redessiné à chaque image derrière le panneau (c'était le plus cher de l'écran de résultats).
function sceneKey(){
  if(!UI_STATES.has(state) || state === 'title' || state === 'pet' || fadeDir !== 0) return null;
  // v63 (perf) : pendant l'indice de la suite (fin de chapitre), stateT est remis à 0 à chaque étape : on compte alors le
  // temps de l'indice, sinon tout le jeu sous le voile était redessiné en pleine résolution à chaque image pendant 4 s
  const t = state === 'chapter' && clearInfo && clearInfo.teaser ? clearInfo.teaser.t : stateT;
  if(t < 16) return null;
  return `${state}|${chIndex}|${rIndex}|${muted}|${SET.timer}|${skinOf().id}|${teaserBackBaked() ? 'indice' : ''}|${dimToBake()}`;
}
// v63 (perf) : une fois l'écran posé (jeu figé), le voile sombre des écrans par-dessus le jeu ne change plus : il est peint
// une fois dans le calque 'monde' au lieu de recouvrir tout l'écran à chaque image (un remplissage plein écran de moins ;
// en rendu logiciel sur un écran de 2100 px, c'est le quart du temps de l'image). Même opacité que dans overlayDim.
const DIM_OF = {pause:0.55, over:0.62, chapter:0.6, win:0.55};
let DIM_BAKED = false;
function dimToBake(){
  if(!(state in DIM_OF) || fadeDir !== 0 || stateT < 16) return 0;
  if(state === 'chapter' && (!clearInfo || clearInfo.teaser)) return 0;   // l'indice de la suite a son propre voile
  return DIM_OF[state];
}
function drawScene(cx, cy){
  let sx = 0, sy = 0;
  if(shake > 0){ sx = shake * (Math.sin(frame * 1.7) * 0.6 + Math.sin(frame * 3.3) * 0.4); sy = shake * (Math.cos(frame * 2.1) * 0.6 + Math.sin(frame * 4.1) * 0.4); }
  ctx.save();
  ctx.translate(sx, sy);
  drawBackground(cx, cy);
  drawTribunes(cx, cy);   // défi final : le public (12e)
  ctx.save();
  worldCam(cx, cy);   // v55 : ctx.translate(-cx, -cy), ou le gros plan de la fin du Seigneur Pourpre
  drawWorld();
  ctx.restore();
  drawAmbient(cx, cy);
  const [hx, hy] = camPoint(ix(player) + player.w / 2, iy(player) + player.h / 2, cx, cy);   // v55 : suit le gros plan (worldCam)
  drawLighting(hx, hy);
  if(!LITE || CANVAS_UI || !theme().dark) drawLavaHeat(cy);   // effets légers : la carte de lumière éclaire déjà la lave (08e)
  drawSkinGlowOver();
  worldCam(cx, cy); drawBulles();   // après l'éclairage (09)
  ctx.restore();

  // the HUD steps aside while a boss makes its entrance
  const ck = Math.max(cineBars(), finHudFade(), opHudFade());   // v63 : le HUD s'efface aussi pendant la scène de fin (vol de la ficelle)
  if(ck < 0.99){ ctx.save(); ctx.globalAlpha = 1 - ck; if(ck === 0 && LITE && !CANVAS_UI && !isSpeedrun()) hudLeger(); else drawHUD(); ctx.restore(); }
}
// v0.10.01 (petits PC) : effets légers : le HUD (une vingtaine de tracés et de textes) est peint dans une bande de la largeur
// de l'écran, refaite une image sur quatre (la pièce tourne à 15 images par seconde, on ne le voit pas), aussitôt si un
// cœur, une pièce ou le boss change ; le reste du temps, une simple copie. Trois fois moins cher qu'avant
const HUD_BANDE = {c:null, g:null, k:'', age:0}, HUD_BANDE_H = 84;
toilesGardees(() => { HUD_BANDE.c = HUD_BANDE.g = null; HUD_BANDE.k = ''; });
function hudLeger(){
  const B = HUD_BANDE, w = canvas.width, h = Math.ceil(HUD_BANDE_H * SCALE);
  if(!B.c){ B.c = document.createElement('canvas'); B.g = toileCtx(B.c); }
  updateHudFade();   // une plaquette qui s'efface au passage de XELIAX : suivie à chaque étape
  const F = HUD_FADE.k, k = `${w}|${state}|${F[0]}|${F[1]}|${F[2]}|${lives}|${heartFill}|${chCoins}|${chGem}|${hasKey}|${gdir}|${chIndex}|${rIndex}|${boss && boss.alive ? boss.hp : ''}|${player.dashReady && player.dashCD <= 0}`;
  // pas dans la même image qu'un morceau du fond (S2D.fait, 08d), sauf s'il a déjà trop attendu
  if(k !== B.k || (++B.age >= 4 && (!S2D.fait || B.age >= 7))){
    B.k = k; B.age = 0;
    if(B.c.width !== w || B.c.height !== h){ B.c.width = w; B.c.height = h; }
    else { B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.clearRect(0, 0, w, h); }
    const prev = ctx; ctx = B.g; ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.globalAlpha = 1;
    try{ drawHUD(); } finally { ctx = prev; }
  }
  const m = ctx.getTransform(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(B.c, 0, 0); ctx.setTransform(m);
}
let LITE_DECK = 0;
function fondPlein(col){ ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillRect(0, 0, canvas.width, canvas.height); }
function render(alpha){
  if(alpha !== undefined) ALPHA = alpha;
  if(!room) return;
  fxTick = frame !== lastRenderFrame; lastRenderFrame = frame;
  syncDeck();
  // v0.10.01 : sous un écran figé, une couleur pleine : si son fond gardé s'est vidé, rien ne s'accumule (pas de traînées). La page des
  // chapitres repart de l'image d'avant (PAGE_K, 13), le coin s'en charge lui-même (il ne redessine pas toujours)
  if(UI_STATES.has(state) && state !== 'pet' && !(state === 'title' && (LITE || menu.page === 'chapters' || menu.from === 'chapters'))) fondPlein(PAL.nuit);
  if(state === 'pet'){ drawPet(); drawIris(); return; }
  if(state === 'ending'){ drawEnding(); drawEndSkip(); drawIris(); return; }
  if(state === 'annonce'){ drawAnnonce(); drawIris(); return; }   // v0.10 : annonce de la saison 2 (12d)
  if(state === 'opening'){ drawOpening(); if(OP.skippable && OP.t >= 30 && OP.t < OP_T.go + 110) drawSkipHint(); drawIris(); return; }
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  if(state === 'intro'){ drawIntro(); return; }   // v63 : crédits et écran titre (13h_demarrage.js)
  // v0.10.01 (petits PC) : effets légers, page des chapitres posée (pas de changement de page) : le canvas sous les cartes
  // n'est repeint qu'une image sur trois. Sans carte graphique, chaque image où il change oblige à recomposer les cartes en
  // 3D par-dessus (plus de 25 ms) ; les cartes, elles, bougent toujours à chaque image (syncDeck, plus haut)
  if(state === 'title' && LITE && menu.page === 'chapters' && !menu.from && menu.t >= 1 && fadeDir === 0 && (++LITE_DECK % 3)) return;
  if(state === 'title'){ drawMenu(); drawMenuToast(); drawVersion(); drawIris(); return; }
  const cx = lerp(prevCamX, camX, ALPHA), cy = lerp(prevCamY, camY, ALPHA);
  viewX = cx; viewY = cy;
  const sk = sceneKey();
  const dimA = sk ? dimToBake() : 0;
  if(sk) cachedLayer('monde', sk, () => {
    drawScene(cx, cy);
    if(teaserBackBaked()) drawTeaserBack(1);   // v63 (perf) : voile de l'indice compris
    if(dimA){ ctx.fillStyle = `rgba(10,6,28,${dimA})`; ctx.fillRect(0, 0, W, H); }   // v63 (perf) : voile de l'écran compris
  });
  else drawScene(cx, cy);
  DIM_BAKED = dimA > 0;
  drawCine();
  drawFinaleOverlay(cx, cy);
  drawFinalePrompt();
  drawBanner();
  if(state === 'pause') drawPause();
  if(state === 'over') drawGameOver();
  if(state === 'chapter') drawChapterClear();
  if(state === 'win') drawWin();
  drawTalk();
  drawToast();
  drawBossDemo();
  drawFlyers();
  drawOpFondu();   // l'ouverture passée s'efface sur la salle (12b)
  drawIris();
}

// =====================================================================
//  INPUT
// =====================================================================
function confirmAction(){
  if(fadeDir < 0 && state === 'play' && !bossDemo) return false;   // v0.10 : la salle s'éclaire et XELIAX bouge déjà : le saut compte aussi
  if(fadeDir !== 0) return true;
  if(bossDemo && state === 'play'){ input.demoNext = true; return true; }
  if(state === 'title'){ menuKey('enter'); return true; }
  if(state === 'over'){
    // boss rooms: the whole fight again, from phase 1 (v55); anywhere else: back to the start of the chapter
    if(room.boss) transition(restartPhase);
    else if(chapter.bonus) transition(restartRoom);
    else transition(() => { continues++; startChapter(chIndex, false); timerRunning = false; anim.appear = 0; setState('play'); });
    return true;
  }
  if(state === 'chapter' && teaserSkip()) return true;
  if((state === 'chapter' || state === 'win') && stateT < 45) return true;
  if(state === 'chapter'){
    if(clearInfo && clearInfo.bonus){ toMenu(); return true; }
    if(demoOn() && !isUnlocked(chIndex + 1)){ toMenu(); showToast('Fin de la démo : merci d\'avoir joué. La suite arrive bientôt.', 260); return true; }
    transition(() => { DECOR.lance = true; startChapter(chIndex + 1, true); anim.appear = 0; setState('play'); });
    return true;
  }
  if(state === 'win'){
    // end of season 2: after the ending, the credits roll
    const s2 = clearInfo && clearInfo.season === 2;
    if(s2 && !demoOn() && !defiAnnonce()){ ouvreDefi(); return true; }   // v0.10.01 : le défi final (12e)
    if(s2 && defiAnnonce()){ lanceDefi(); return true; }
    toMenu();
    if(s2) goPage('credits', 1);
    return true;
  }
  if(state === 'talk'){ advanceTalk(); return true; }
  if(state === 'pause'){ setState('play'); return true; }
  return false;
}

function pressJump(){
  initAudio();
  input.jumpHeld = true;
  if(confirmAction()) return;
  input.jumpPressed = true;
}

// v63 : pendant la scène de fin (feux d'artifice, « QUOI ?! », carton « À suivre… »), la pause est réduite :
// reprendre ou couper le son ; quitter ou recommencer n'y aurait pas de sens (la fin ne serait pas enregistrée)
function backToMenu(){ if(state === 'pause' && finaleT > 0) return; if(state === 'pause' || state === 'over'){ keepResume(); toMenu(); } else if(state === 'pet') closePet(); }

// pause : dans une salle de boss on recommence tout le combat (phase 1, cœurs pleins, comme après une mort ;
// v55 : avant, on reprenait la phase en cours sans rendre de cœurs) ; ça ne compte pas comme un « continue »
function pauseRestart(){
  if(finaleT > 0) return;   // v63 : pause réduite pendant la scène de fin
  transition(() => {
    if(room.boss) restartPhase(false);
    else { startChapter(chIndex, false); timerRunning = false; anim.appear = 0; setState('play'); }
  });
}
// pause : la page Commandes s'ouvre par-dessus la partie, qui reste en attente ; le retour ramène à la pause
function openPauseKeys(){
  if(finaleT > 0) return;   // v63 : pause réduite pendant la scène de fin
  menu.pauseKeys = true; menu.splash = null; menu.page = 'controls'; menu.from = null; menu.t = 1;
  menu.sel.controls = 0; menu.ctrlCol = PAD.on ? 1 : 0; menu.bindWait = null; menu.padWait = null; menu.drag = null; menu.down = null; menu.hits = [];
  SFX.menu(); setState('title');
}
function togglePause(){
  if(state === 'play' && fadeDir === 0) setState('pause');
  else if(state === 'pause') setState('play');
}

window.addEventListener('keydown', e => {
  if(adminOpen) return;           // typing the admin password
  // v63 : page Commandes, en attente d'un bouton de la manette : Échap annule, les autres touches ne font rien
  if(state === 'title' && menu.padWait){ e.preventDefault(); if(!e.repeat && e.key === 'Escape') padBindCancel(); return; }
  if(state === 'title' && menu.bindWait){ e.preventDefault(); if(!e.repeat) bindKey(e.key); return; }   // page Commandes : on attend la nouvelle touche
  let k = e.key.toLowerCase();
  if(state === 'play' || state === 'talk') k = gameKey(k);   // touches choisies par le joueur
  if(k === 'a' && state === 'chapter' && feedbackBtn){ if(!e.repeat) openFeedback(); return; }   // fin de la démo : donner son avis
  if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) e.preventDefault();
  initAudio();
  if(state === 'annonce'){ if(!e.repeat) annonceKey(k); return; }   // v0.10 : annonce de la saison 2 (12d)
  if(state === 'intro'){ if(!e.repeat && introKey(k)) e.preventDefault(); return; }   // v63 : passer les crédits, entrer
  if(state === 'pet'){
    if(e.repeat) return;
    if(k === 'a' || k === 'arrowleft') petSelect(-1);
    else if(k === 'd' || k === 'arrowright') petSelect(1);
    else if(k === ' ' || k === 'w' || k === 'arrowup' || k === 'enter') petGive(pet.sel);
    else if(k === 'e' || k === 's' || k === 'arrowdown') petTouch('belly');
    else if(k === 'escape' || k === 'q' || k === 'p') closePet();
    else if(k === 'm') setMuted(!muted);
    return;
  }
  if(state === 'title'){
    if(k === 'backspace') e.preventDefault();
    if(k === 'm'){ if(!e.repeat) setMuted(!muted); return; }
    menuKey(k, e.repeat);
    return;
  }
  if(state === 'pause' && pauseKey(k, e.repeat)) return;   // v0.10.01 : la pause en catégories (13)
  if(k === 'a' || k === 'arrowleft') input.left = true;
  if(k === 'd' || k === 'arrowright') input.right = true;
  if(k === 'w' || k === 'arrowup') input.up = true;       // ▲ / ▼ gardés : dash en diagonale
  if(k === 's' || k === 'arrowdown') input.down = true;
  if((k === 'w' || k === ' ' || k === 'arrowup' || k === 'enter') && !e.repeat) pressJump();
  if(k === 'j' && !e.repeat && state === 'play'){ input.shootPressed = true; input.shootHeld = true; }
  if((k === 'k' || k === 'shift') && !e.repeat && state === 'play') input.dashPressed = true;
  if((k === 'e' || k === 's' || k === 'arrowdown') && !e.repeat) interact();
  if(k === 'escape' && !e.repeat && state === 'win' && defiAnnonce() && stateT >= 45){ e.preventDefault(); quitteDefi(); return; }
  if((k === 'p' || k === 'escape') && !e.repeat){
    if(bossDemo && state === 'play'){ if(bossDemo.i > 0){ bossDemo.i--; bossDemo.t = 12; } else bossDemo = null; SFX.menu(); }   // tuto du boss : Échap = page précédente, puis fermer
    else if(state === 'talk') endTalk(); else togglePause();
  }
  if(k === 'r' && !e.repeat && isSpeedrun()) srRestart();
  if(k === 'm' && !e.repeat) setMuted(!muted);
  if(k === 'q' && !e.repeat) backToMenu();
  if(k === 'c' && !e.repeat && state === 'over') confirmAction();
  if(k === 'c' && !e.repeat && state === 'pause' && !room.boss){ if(isSpeedrun()) pauseRestartRoom(); else pauseRestart(); }   // C : le chapitre (bonus : la salle, R y relance le défi)
  if(k === 't' && !e.repeat && state === 'pause') openPauseKeys();
});
window.addEventListener('keyup', e => {
  const k = gameKey(e.key.toLowerCase());
  if(k === 'a' || k === 'arrowleft') input.left = false;
  if(k === 'd' || k === 'arrowright') input.right = false;
  if(k === 'w' || k === 'arrowup') input.up = false;
  if(k === 's' || k === 'arrowdown') input.down = false;
  if(k === 'w' || k === ' ' || k === 'arrowup' || k === 'enter'){ input.jumpHeld = false; menu.credFast = false; }
  if(k === 'j') input.shootHeld = false;
});
window.addEventListener('blur', () => { input.left = input.right = input.jumpHeld = input.shootHeld = input.up = input.down = false; if(state === 'play') setState('pause'); });
// onglet fermé ou page rechargée en pleine partie : on retient la salle comme avec « pause → menu » (keepResume),
// sinon tout le chapitre en cours était perdu et il fallait le recommencer depuis la première salle
window.addEventListener('pagehide', () => { try{ if(['play', 'pause', 'over', 'talk'].includes(state) && fadeDir === 0) keepResume(); }catch(e){} });

// menus : clics de souris, glisser (les cartes, les curseurs, les crédits) et molette ; en jeu, un clic valide un écran par-dessus
// (v63 : plus de commandes tactiles, le jeu se joue au clavier ou à la manette, voir 13e_manette.js)
function canvasPoint(ev){
  const r = canvas.getBoundingClientRect();
  return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H];
}
canvas.addEventListener('pointerdown', ev => {
  initAudio();
  canvas.focus({preventScroll:true});
  const [x, y] = canvasPoint(ev);
  if(state === 'intro'){ introPress(x, y); return; }
  if(state === 'annonce'){ annoncePointer(x, y); return; }
  if(state === 'pet'){ if(fadeDir === 0) petPointer(x, y); return; }
  if(state === 'ending' || state === 'opening'){ input.jumpPressed = true; return; }
  if(state === 'title'){ try{ canvas.setPointerCapture(ev.pointerId); }catch(e){} menuPointerDown(x, y); return; }
  const fb = feedbackBtn;   // fin de la démo : bouton « Donne ton avis »
  if(state === 'chapter' && fb && x >= fb.x && x <= fb.x + fb.w && y >= fb.y && y <= fb.y + fb.h){ openFeedback(); return; }
  if(state === 'pause'){ try{ canvas.setPointerCapture(ev.pointerId); }catch(e){} pausePointer(x, y); return; }
  if(state === 'over' || state === 'chapter' || state === 'win' || state === 'talk') confirmAction();
  else if(state === 'play'){
    if(bossDemo){ confirmAction(); return; }   // fiche du boss : un clic = page suivante
    if(idle.phase === 'ko'){ idleWake(); return; }
    if(finaleT > 0){ input.jumpPressed = true; return; }
    if(nearNpc){ interact(); return; }
    const wx = x + viewX, wy = y + viewY;
    if(Math.abs(wx - (player.x + player.w / 2)) < 22 && wy > player.y - 14 && wy < player.y + player.h + 4) pokeHero();
  }
});
canvas.addEventListener('pointermove', ev => {
  const [x, y] = canvasPoint(ev);
  if(state === 'title') menuPointerMove(x, y, (ev.buttons & 1) === 1);
  else {
    if(state === 'pause' && PAUSE.drag){ if(ev.buttons & 1) pauseSlide(PAUSE.drag, x); else PAUSE.drag = null; }
    menu.mx = x; menu.my = y;   // v63 : la pause éclaire la ligne sous la souris (et le bouton « avis » de fin de démo)
    const over = state === 'pause' && pauseBtns.some(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) || premOver(x, y);
    const cur = over ? 'pointer' : '';
    if(canvas.style.cursor !== cur) canvas.style.cursor = cur;
  }
});
canvas.addEventListener('pointerup', ev => { PAUSE.drag = null; if(state === 'title'){ const [x, y] = canvasPoint(ev); menuPointerUp(x, y); } });
canvas.addEventListener('pointercancel', () => { menu.drag = null; menu.down = null; });
canvas.addEventListener('wheel', ev => {
  if(state !== 'title') return;
  ev.preventDefault();
  menuWheel(Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY);
}, {passive:false});
// poking XELIAX during a level: he giggles
function pokeHero(){
  anim.wobV += 1.1; setFace(anim, 'open', 26);
  [988, 1175, 1319].forEach((f, k) => tone(f, 0.06, 'triangle', 0.035, null, k * 0.06));
  popup(player.x + player.w / 2, player.y - 6, pick(['Hihi !', 'Hé !', 'Ça chatouille !']), '#ffe58a');
  idle.t = 0;
}

// =====================================================================
//  LOOP: fixed 60 Hz simulation, frames in between are interpolated
// =====================================================================
let last = null, acc = 0;
// physics run at a fixed 60 steps per second; drawing happens on every screen refresh (60, 120, 144 Hz…)
// with positions interpolated between steps, so a 120 Hz screen shows 120 smooth images per second
let fpsShown = 0, fpsAcc = 0, fpsN = 0;
// v63 (perf) : boucles requestAnimationFrame en attente (+1 quand on en demande une, −1 quand elle s'exécute) : doit
// toujours valoir 1 (affiché par le diagnostic F3, vérifié par tests_perf.js)
let RAF_LIVE = 0;
function rafLoop(){ RAF_LIVE++; requestAnimationFrame(loop); }
// v54 : qualité automatique. perfQ.ref = durée d'un rafraîchissement de l'écran (≈4,2 ms à 240 Hz, 16,7 ms à 60 Hz),
// mesurée en continu ; si les images prennent nettement plus longtemps pendant ~1 s, on dessine en plus petit.
// v63 (perf) : room = la salle où l'on mesure ; down = salle de la dernière baisse ; up = salle de la dernière remontée
const perfQ = {avg:16.7, slow:0, ref:16.7, fast:0, drops:0, room:null, down:null, up:null, vite:0, essai:null, vain:0};
const UI_STATES = new Set(['intro', 'title', 'pause', 'chapter', 'win', 'over', 'pet']);   // v62 : écrans d'interface, toujours nets
// v0.10.01 (petits PC) : deux leviers. RES_K (résolution du jeu) et LITE (« effets légers », 00_bases.js). Le temps se
// compte en millisecondes et non plus en images (à 8 img/s, « 60 images » faisaient 7 s avant la première baisse) :
// - un peu lent (images > 1,45 × l'écran pendant ~0,9 s) : résolution × 0,85, jusqu'à 0,6 (comme avant) ;
// - vraiment lent (sous ~40 img/s pendant 0,3 s, une durée absolue : un bon PC n'y descend jamais) : effets légers
//   tout de suite, puis la résolution baisse plus vite, jusqu'à 0,45.
// Le niveau trouvé est gardé d'une salle à l'autre et noté dans les réglages (SET.qAuto) pour la partie suivante.
// Paramètres > Jeu > Qualité (SET.quality) : 'auto' (défaut), 'haute' (rien ne baisse), 'eco' (effets légers toujours).
const QUAL_MODES = ['auto', 'haute', 'eco'];
const qualMode = () => QUAL_MODES.includes(SET.quality) ? SET.quality : 'auto';
const SLOW_ABS = 25;   // ms : une image plus longue que ça en moyenne (moins de 40 img/s), le PC n'arrive vraiment pas à suivre
function qualityStart(){
  const m = qualMode(), q = SET.qAuto && SET.qAuto.v === 3 ? SET.qAuto : null;   // v 3 : un niveau noté avant la correction de la lenteur dans Firefox est oublié (l'image serait restée floue pour rien)
  if(m === 'haute'){ RES_K = 1; LITE = false; }
  else if(m === 'eco'){ LITE = true; RES_K = q && q.k > 0 ? clamp(q.k, 0.45, 0.85) : 0.85; }
  else if(q && q.k > 0){ RES_K = clamp(q.k, 0.45, 1); LITE = !!q.lite; }
  else { RES_K = 1; LITE = false; }
  perfQ.slow = perfQ.fast = 0; perfQ.down = perfQ.up = null;
  fitCanvas();
}
function qualitySet(k, lite){
  k = Math.round(k * 1000) / 1000; if(k > 0.97) k = 1;
  if(k === RES_K && lite === LITE) return;
  RES_K = k; LITE = lite; perfQ.avg = Math.min(perfQ.avg, perfQ.ref * 1.2); fitCanvas();
  OBJ_SPR.clear(); OBJ_LOT = null; OBJ_N = 0;   // les objets gardés à l'ancienne finesse ne servent plus (Firefox n'accepte que 200 toiles sur la carte graphique)
  if(qualMode() === 'auto'){ SET.qAuto = {k:RES_K, lite:LITE, v:3}; persist(); }
  else if(qualMode() === 'eco'){ SET.qAuto = {k:RES_K, lite:!!(SET.qAuto && SET.qAuto.lite), v:3}; persist(); }
}
// v0.10.01 : dans Firefox, un bon PC peut rester lent plusieurs secondes au lancement (la toile du jeu passe au processeur). Baisser la
// qualité refaisait alors toutes les images, et le lag durait 20 secondes. Un PC déjà vu rapide (vite : ms passées au-dessus de 110
// images/s) essaie donc d'abord une toile neuve ; puis chaque baisse est jugée sur 1,5 s : si elle n'apporte rien, retour à la pleine
// qualité, et on n'y touche plus pendant 45 s
const PC_VITE = 2000, ESSAI_MS = 1500;
// Firefox : quand le jeu rame, c'est le plus souvent que la toile principale et les images gardées ne sont plus ensemble sur la carte
// graphique (chaque image est alors relue par le processeur). Tout refaire d'un coup prend un dixième de seconde ; au plus toutes les 12 s, 6 fois
const FIREFOX = /Firefox\//.test(navigator.userAgent), NEUF = {t:-1e9, n:0};
function toutNeuf(force){   // force : pendant le chargement d'un chapitre (08f), rien ne se voit
  const t = performance.now(); if(!FIREFOX || (!force && (t - NEUF.t < 12000 || NEUF.n >= 6))) return false;
  NEUF.t = t; if(!force) NEUF.n++; jeteImages(true); toileJeuNeuve();
  perfQ.slow = perfQ.fast = 0; perfQ.avg = Math.min(perfQ.avg, 8); PERF_GRACE = Math.max(PERF_GRACE, 30);
  return true;
}
function essaiQualite(dt){   // vrai : rien d'autre à décider pour cette image
  const E = perfQ.essai; if(!E) return false;
  E.t += dt; if(E.t > 400){ E.s += dt; E.n++; }
  if(E.t < ESSAI_MS || E.n < 4) return true;
  perfQ.essai = null;
  if(E.s / E.n > E.avant * 0.8 && E.s / E.n > 9){ perfQ.vain = performance.now() + 45000; perfQ.down = null; qualitySet(1, false); PERF_GRACE = Math.max(PERF_GRACE, 60); }
  return true;
}
// v1.0.1 : LE SECOURS. toutNeuf() ne servait plus à rien après une rechute rapide (12 s d'attente, puis perfQ.vain : 45 s sans rien
// tenter), après 6 fois dans la partie, ni en qualité Haute : le jeu restait à 20-28 images/s. Un PC déjà vu fluide (bien) qui tombe
// nettement en jeu ou dans les menus refait donc tout, quoi qu'il arrive. Attente doublée à chaque fois (4 s, 8 s… 60 s), car un autre
// programme peut aussi être la cause ; elle revient à 4 s après 15 s fluides
const SECOURS = {avg:8, lent:0, bien:0, calme:0, pause:4000, t:-1e9, n:0};
function secours(dt){   // vrai : tout vient d'être refait
  const S = SECOURS;
  if(!FIREFOX || PERF_GRACE > 0 || (DECOR.N && DECOR.room === room)){ S.lent = 0; return false; }
  if(dt < 18) S.bien = Math.min(60000, S.bien + dt);
  S.avg = S.avg * 0.9 + dt * 0.1;
  // le seuil : 40 images/s ; 66 sur un écran rapide où le jeu a déjà dépassé 110 (la boutique restait à 44)
  const seuil = perfQ.vite > PC_VITE && !SET.cap60 ? 15 : SLOW_ABS;
  if(S.avg < seuil * 0.72){ S.lent = 0; S.calme += dt; if(S.calme > 15000) S.pause = 4000; return false; }
  S.calme = 0;
  if(S.avg < seuil || S.bien < 3000){ S.lent = 0; return false; }
  S.lent += dt;
  const t = performance.now();
  if(S.lent < 700 || t - Math.max(S.t, NEUF.t) < S.pause) return false;
  S.t = t; S.n++; S.pause = Math.min(60000, S.pause * 2); S.lent = 0; S.avg = 8;
  if(perfQ.essai) qualitySet(1, false);   // la baisse en cours d'essai n'était pas la bonne réponse : retour à l'image nette
  perfQ.essai = null; perfQ.vain = 0;
  return toutNeuf(true);
}
function autoQuality(dt){
  if(dt < 9) perfQ.vite = Math.min(60000, perfQ.vite + dt);
  // v62 : les menus restent toujours nets. v0.10.01 : les images de 100 à 250 ms comptent aussi (avant, un PC à moins de
  // 10 img/s n'était jamais vu comme lent : la qualité ne baissait pas du tout)
  if(dt > 240 || document.hidden || state === 'pause') return;
  if((!CANVAS_UI || state === 'title') && secours(dt)) return;
  // v0.10.01 : dans les menus (toujours en pleine résolution), seuls les effets légers peuvent s'allumer, si le PC est
  // vraiment lent (moins de 40 img/s pendant 0,6 s) : le monde derrière les cartes des chapitres est alors allégé (13)
  if(CANVAS_UI){
    // Firefox : un menu coincé vers 60 images/s sur un écran rapide (avant, rien n'était tenté au-dessus de 40). On refait la toile et les
    // images, comme en jeu. Un écran à 60 Hz n'est jamais concerné : son intervalle le plus court (ref) est déjà de 16,7 ms
    if(FIREFOX && !SET.cap60 && state === 'title' && PERF_GRACE <= 0){
      if(dt > 2.5) perfQ.ref = Math.min(perfQ.ref + 0.002, dt);
      perfQ.menu = (perfQ.menu || dt) * 0.97 + dt * 0.03;
      perfQ.menuT = perfQ.menu > Math.max(9.5, perfQ.ref * 1.6) ? (perfQ.menuT || 0) + dt : 0;
      if(perfQ.menuT > 1200){ perfQ.menuT = 0; if(toutNeuf()){ perfQ.menu = 0; return; } }
    }
    if(state !== 'title' || LITE || qualMode() !== 'auto' || PERF_GRACE > 0){ if(PERF_GRACE > 0) PERF_GRACE -= Math.max(1, dt / 16.7); perfQ.slow = 0; return; }
    perfQ.avg = perfQ.avg * 0.95 + dt * 0.05;
    if(perfQ.avg > SLOW_ABS){ perfQ.slow += dt; if(perfQ.slow > 600){ if(toutNeuf()) return; perfQ.slow = 0; perfQ.drops++; qualitySet(Math.min(RES_K, 0.85), true); } }
    else perfQ.slow = 0;
    return;
  }
  if(DECOR.N && DECOR.room === room){ perfQ.slow = perfQ.fast = 0; return; }   // un fond d'une autre finesse se prépare (08f) : images pas représentatives
  // v63 (perf) : nouvelle salle → quelques images de grâce (cuissons des plateformes et du décor de la salle)
  if(perfQ.room !== room){ perfQ.room = room; PERF_GRACE = Math.max(PERF_GRACE, 30); perfQ.slow = perfQ.fast = 0; }
  // retour d'onglet, canvas redimensionné, salle neuve : images pas représentatives. v0.10.01 : la grâce se compte
  // en temps (30 images de 60 Hz ≈ 0,5 s) : à 8 img/s, 30 images duraient presque 4 s
  if(PERF_GRACE > 0){ PERF_GRACE -= Math.max(1, dt / 16.7); return; }
  if(dt > 2.5) perfQ.ref = Math.min(perfQ.ref + 0.002, dt);   // le plus court intervalle vu = la fréquence de l'écran
  perfQ.avg = perfQ.avg * 0.95 + dt * 0.05;
  const mode = qualMode();
  if(mode === 'haute') return;
  if(mode === 'auto' && (essaiQualite(dt) || performance.now() < perfQ.vain)) return;
  // v63 : avec la limite à 60 images/s, l'intervalle normal est ~16,7 ms même sur un écran 240 Hz : ne pas le prendre pour de la lenteur
  const ref = SET.cap60 ? Math.max(perfQ.ref, 15.5) : Math.max(perfQ.ref, 5.7);   // la qualité ne baisse que sous 120 images/s environ (5,7 × 1,45 = 8,3 ms) : au-dessus, l'image reste nette
  const eco = mode === 'eco', kMax = eco ? 0.85 : 1;
  const verySlow = perfQ.avg > Math.max(SLOW_ABS, ref * 1.45);
  const kMin = verySlow || LITE ? 0.45 : 0.6;
  if(perfQ.avg > ref * 1.45 && (RES_K > kMin + 0.001 || (verySlow && !LITE))){
    perfQ.fast = 0;
    perfQ.slow += dt;
    if(perfQ.slow > (verySlow ? 300 : 900)){
      const bon = mode === 'auto' && perfQ.vite > PC_VITE;
      if(mode === 'auto' && toutNeuf()) return;
      if(bon) perfQ.essai = {avant:perfQ.avg, t:0, s:0, n:0};
      perfQ.drops++; perfQ.slow = 0; perfQ.down = room;
      if(verySlow && !LITE) qualitySet(Math.min(RES_K, 0.85), true);   // d'abord les effets légers (le plus gros gain)
      else qualitySet(Math.max(kMin, RES_K * (verySlow ? 0.8 : 0.85)), LITE);
      perfQ.avg = ref;
    }
  } else {
    perfQ.slow = 0;
    // v63 : la qualité REMONTE quand le PC suit de nouveau (avant, elle ne faisait que baisser : un seul moment lent
    // — chargement, autre programme, onglet en arrière-plan — laissait le jeu flou jusqu'au rechargement de la page).
    // Il faut ~3 s d'images rapides pour remonter d'un cran (plus longtemps après plusieurs baisses).
    // v63 (perf) : jamais dans la salle où elle vient de baisser, et une seule fois par salle : chaque changement de
    // résolution recuit tout le décor, un va-et-vient baisse / remonte faisait une saccade toutes les quelques secondes.
    // v0.10.01 : la résolution remonte d'abord ; les effets légers s'en vont en dernier (jamais en mode Économie)
    const canUp = RES_K < kMax || (LITE && !eco);
    if(canUp && perfQ.avg < ref * 1.15 && perfQ.down !== room && perfQ.up !== room){
      perfQ.fast += dt;
      if(perfQ.fast > 3000 * Math.min(5, 1 + perfQ.drops)){   // attente plus longue si ça a déjà ramé (pas de va-et-vient)
        perfQ.fast = 0; perfQ.up = room;
        if(RES_K < kMax) qualitySet(Math.min(kMax, RES_K / 0.85), LITE); else qualitySet(RES_K, false);
      }
    } else perfQ.fast = 0;
  }
}
// v63 (perf) : retour d'onglet (ou page reprise depuis le cache du navigateur) : on repart de zéro. Pas de rattrapage
// de la simulation (avant : jusqu'à 6 étapes d'un coup dans la première image), le compteur d'images/s ne compte plus
// le temps passé dans l'autre onglet (il affichait 20 img/s au lieu de 60), la qualité automatique attend 30 images.
function loopReset(){
  last = null; lastDraw = null; acc = Math.min(acc, STEP - 0.001);
  fpsAcc = 0; fpsN = 0;
  perfQ.slow = 0; perfQ.fast = 0; PERF_GRACE = Math.max(PERF_GRACE, 30);
  visSteps = 0;
}
document.addEventListener('visibilitychange', loopReset);
window.addEventListener('pageshow', loopReset);
// la pause passe en pleine résolution (texte net) seulement si elle dure : une pause d'un éclair (changement d'onglet
// et retour aussitôt) ne réalloue plus le canvas ni ne recuit les images du décor, deux fois par aller-retour
// (visSteps : étapes jouées depuis le dernier retour d'onglet ; des allers-retours répétés ne l'additionnent pas)
const PAUSE_SHARP_T = 30;
let visSteps = 0;
function uiCanvas(){ return UI_STATES.has(state) && (state !== 'pause' || (stateT >= PAUSE_SHARP_T && visSteps >= PAUSE_SHARP_T && !document.hidden)); }
// v54 : on dessine à chaque rafraîchissement de l'écran (60, 144, 240 Hz…) ; option SET.cap60 pour se limiter à 60 images/s si le PC rame.
let nextDraw = 0, lastDraw = null;
function loop(ts){
  RAF_LIVE--;
  // v63 (perf) : onglet caché (si le navigateur appelle encore la boucle) : la partie est en pause, rien ne s'accumule
  if(document.hidden){ last = null; lastDraw = null; rafLoop(); return; }
  if(toilesTic(state !== 'play')){ last = lastDraw = null; rafLoop(); return; }   // v0.10.01 : la carte graphique a perdu des images ? On les repeint (00c)
  if(last === null) last = ts;
  if(decorNoir(ts)){ last = ts; lastDraw = null; rafLoop(); return; }   // v0.10.01 : le noir du fondu attend que le décor soit peint (08f)
  acc += Math.min(ts - last, 100);
  last = ts;
  const d0 = DIAG.on ? performance.now() : 0;
  let nSteps = 0;
  while(acc >= STEP){ step(); acc -= STEP; nSteps++; if(platforms !== DECOR.noir && fade >= 0.9) break; }   // nouvelle salle, écran noir : la suite attend
  visSteps += nSteps;
  if(platforms !== DECOR.noir && decorNoir(ts)){ acc = 0; lastDraw = null; rafLoop(); return; }
  if(DIAG.on) diagStep(performance.now() - d0, nSteps);
  // v63 : correction du bouton « Limiter à 60 images/s ». Avant, nextDraw avançait de 16,7 ms à CHAQUE image dessinée,
  // même sans la limite : sur un écran 144 ou 240 Hz il filait 2,4 à 4 fois plus vite que l'horloge, et en activant
  // la limite après quelques minutes l'écran restait figé (interrupteur bloqué sur NON) jusqu'à ce que l'horloge le rattrape.
  // Maintenant il ne sert qu'avec la limite, et ne peut jamais être en avance de plus d'une image.
  if(SET.cap60){
    if(nextDraw > ts + 1000 / 60) nextDraw = ts;   // garde-fou : jamais plus d'une image d'avance
    if(ts < nextDraw - 2){ rafLoop(); return; }
    nextDraw += 1000 / 60; if(nextDraw < ts) nextDraw = ts + 1000 / 60;
  } else nextDraw = ts;
  if(lastDraw !== null){
    const dt = ts - lastDraw;
    // v63 (perf) : un trou de plus de 250 ms (onglet, veille, fenêtre réduite) ne compte ni pour la qualité ni pour le compteur
    if(dt < 250){ autoQuality(dt); fpsAcc += dt; fpsN++; if(fpsAcc >= 500){ fpsShown = Math.round(fpsN * 1000 / fpsAcc); fpsAcc = 0; fpsN = 0; } }
    else { fpsAcc = 0; fpsN = 0; }
  }
  lastDraw = ts;
  canvasModeSync(uiCanvas());   // v62 : menus en pleine résolution, jeu avec la qualité automatique
  const r0 = DIAG.on ? performance.now() : 0;
  decorPompe();   // une tranche de décor à l'avance (08f)
  render(acc / STEP);
  if(DIAG.on){ diagRender(performance.now() - r0); drawDiag(); }
  else if(SET.fps){ ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); cartouche(W - 74, H - 24, 66, 18, {r:4, d:2, fill:PAL.prune}); txt(`${fpsShown} img/s`, W - 41, H - 11, 11, fpsShown >= 58 ? PAL.oliveClair : PAL.mie, 700); }   // passe 2 : cartouche plein (F3 : le diagnostic le remplace)
  if(SAVE_DIRTY) persistTick();   // v63 (perf) : pièces ramassées enregistrées au plus une fois par seconde
  rafLoop();
}

// keep a run going when the page is updated while someone is playing
function hotData(){
  return {v:1, state, chIndex, rIndex, score, lives, elapsed, hasDJ, canShoot, hasWall, hasDash, runFromStart, continues, chStartTime, chCoins, chGem, collected:[...collected]};
}
function restoreFrom(d){
  try{
    if(!(d && d.v === 1 && Number.isInteger(d.chIndex) && CHAPTERS[d.chIndex] && CHAPTERS[d.chIndex].rooms[d.rIndex])) return false;
    if(!['play', 'pause', 'over', 'talk'].includes(d.state)) return false;
    score = d.score | 0; lives = Math.max(1, d.lives | 0); elapsed = +d.elapsed || 0;
    hasDJ = !!d.hasDJ; canShoot = !!d.canShoot; hasWall = !!d.hasWall; hasDash = !!d.hasDash; runFromStart = !!d.runFromStart; continues = d.continues | 0;
    const g = CHAPTERS[d.chIndex].grants || {};   // v55 : ce que le chapitre donne d'office (ex. l'arme dès la Forteresse) est rendu aux anciennes reprises
    if(g.dj) hasDJ = true; if(g.shoot) canShoot = true; if(g.wall) hasWall = true; if(g.dash) hasDash = true;
    chStartTime = +d.chStartTime || 0; chCoins = d.chCoins | 0; chGem = !!d.chGem;
    collected = new Set(Array.isArray(d.collected) ? d.collected : []);
    chCoinsTotal = CHAPTERS[d.chIndex].rooms.reduce((a, r) => a + (r.coins || []).length, 0);
    hud.lastLives = lives;
    loadRoom(d.chIndex, d.rIndex);
    bannerT = 0; timerRunning = elapsed > 0;
    setState('pause');
    return true;
  }catch(e){ return false; }
}
function start(data){
  if(MOBILE){ showMobileScreen(); return; }   // v63 : téléphone ou tablette : pas de jeu, l'écran « Ouvre cette page sur un PC » (13f_ecran_mobile.js)
  qualityStart();   // v0.10.01 : la qualité trouvée à la partie précédente (ou choisie dans Paramètres > Jeu)
  menuSel = defaultChapter();
  menu.page = 'home'; menu.t = 1; menu.from = null; menu.introT = 0; menu.splash = null;
  menu.scroll = appPos(appIndex(menuSel));
  // v63 : crédits puis écran titre (13h_demarrage.js), sauf avec ?skipIntro=1 : alors l'accueil tout de suite
  if(!restoreFrom(data || {})){ loadRoom(menuSel, 0); if(!introStart()) setState('title'); }
  if(annonceParam() && !DEMO) startAnnonce(true);   // v0.10 : ?ending=1 = voir l'annonce de la saison 2 (essais)
  rafLoop();
}
try{ if(window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(hotData); }catch(e){}
if(window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
