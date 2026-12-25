// =====================================================================
//  v63 : LE DÉMARRAGE DU JEU, une petite machine à états avant le menu
//    BOOT_CREDITS  les crédits (4 s : fondu d'entrée 0,7 s, 2,6 s, fondu de sortie 0,7 s)
//    TITLE_SCREEN  l'écran titre : les Plaines la nuit, XELIAX près de sa ficelle, la pie devant la lune
//    MAIN_MENU     l'accueil qui existait déjà (state 'title', 13_interface_menus.js), puis le jeu
//  Pendant les deux premières étapes, le jeu est dans l'état state = 'intro'. Tout passe par la boucle unique
//  (step et render, 14_cartes_controles_boucle.js) : pas de setTimeout, pas de deuxième requestAnimationFrame,
//  pas d'écouteur en plus (le clavier, la souris et la manette arrivent par les gestionnaires de 14 et 13e).
//  La minuterie compte les pas du moteur (60 par seconde) ; onglet caché = tout se fige.
//  v0.10.01 : la toute première fois (aucune partie sur ce PC), une petite scène remplace les deux étapes : 13h_premiere_fois.js.
//  La séquence ne passe qu'à l'ouverture du jeu (start) ; ?skipIntro=1 dans l'adresse va droit à l'accueil.
//  Sur téléphone, rien de tout ça : l'écran « Ouvre cette page sur un PC » reste seul (13f).
// =====================================================================
const BOOT_CREDITS = 'BOOT_CREDITS', TITLE_SCREEN = 'TITLE_SCREEN', MAIN_MENU = 'MAIN_MENU';
const INTRO_IN = 42, INTRO_HOLD = 156, INTRO_OUT = 42;          // en pas du moteur (1/60 s)
const INTRO_CREDITS = INTRO_IN + INTRO_HOLD + INTRO_OUT;        // 240 pas = 4 s
const INTRO_SKIP = 36;                                          // on ne peut passer les crédits qu'après 0,6 s
const TITLE_READY = 24;                                         // l'écran titre écoute après 0,4 s (pas de double appui)
const TITLE_OPEN = 44;                                          // ouverture vers l'accueil : 0,73 s
const TITLE_FADE = 20;                                          // la même, en fondu, avec « Animations réduites »
const TITLE_SEAM = 176;                                         // y de la ficelle sous le titre = la ligne d'ouverture
const INTRO = {
  phase:MAIN_MENU, t:0, log:[], wait:0, carry:0,
  fontsOk:!document.fonts || document.fonts.status === 'loaded',
  hero:makeCharAnim(), pie:{x:0, y:0, t:0, on:false, wait:80},
  file:null, repos:0,   // ce qu'il reste à préparer (introPrepare)
  snap:null, scratch:null, grain:null, grainP:null, pieC:null,
  stars:[], bugs:[], blades:[],
  prem:false, cam0:0,   // première ouverture du jeu (13h_premiere_fois.js) ; cam0 : le décor a déjà défilé pendant sa scène
};
try{ if(document.fonts) document.fonts.ready.then(() => { INTRO.fontsOk = true; }); }catch(e){ INTRO.fontsOk = true; }
// tout ce que la scène anime est créé une fois ici (positions tirées par hash, donc toujours les mêmes)
for(let i = 0; i < 70; i++) INTRO.stars.push({x:hash(i * 13 + 5) * (W + 40) - 20, y:hash(i * 17 + 3) * 220, r:hash(i * 3) > 0.82 ? 2 : 1, a:0.2 + 0.6 * hash(i * 29), tw:i % 5 === 0});
for(let i = 0; i < 14; i++) INTRO.bugs.push({x:60 + hash(i * 41 + 7) * 520, y:236 + hash(i * 23 + 1) * 70, ph:hash(i * 11) * TAU, sp:0.012 + hash(i * 5 + 2) * 0.014});
for(let i = 0; i < 46; i++) INTRO.blades.push({x:hash(i * 7 + 3) * (W + 20) - 10, h:3 + hash(i * 19) * 5, lean:(hash(i * 31) - 0.5) * 3});
const TITLE_SKY = [[0, '#0b0c22'], [0.45, '#151838'], [0.72, '#23264a'], [1, '#2e2c4c']];
const TITLE_TH = {tree:'#1b3134'};
const TITLE_LOIN = {lum:'#6f86c0', omb:'#0c1026', bas:'#39436c', sens:1, force:0.6}, TITLE_PRES = {lum:'#6a8fb0', omb:'#080d18', bas:'#22384a', sens:1, force:0.55, arbres:'#2c5a58', nuit:0.62};
const TITLE_INK = '#08091a';   // la silhouette de la pie
const TITLE_MOON = {x:514, y:82, r:24};
const PIE_SIL = {x:-24, y:-20, w:48, h:40, state:'hover', phase:1, hitT:0, inv:0, face:-1, lost:true};
const TITLE_LOOK = {x:0, y:0};

const introSkipParam = () => { try{ return new URLSearchParams(location.search).get('skipIntro') === '1'; }catch(e){ return false; } };
function introGo(p){ INTRO.phase = p; INTRO.t = 0; INTRO.log.push(p); }
// appelé une fois par start() ; renvoie faux si l'on va directement au menu
function introStart(){
  INTRO.log.length = 0; INTRO.wait = 0; INTRO.carry = 0;
  if(introSkipParam()){ introGo(MAIN_MENU); return false; }
  INTRO.prem = debutNeuf(); INTRO.cam0 = 0;
  introGo(INTRO.prem ? PREMIERE : BOOT_CREDITS);
  if(INTRO.prem) premStart();
  INTRO.file = introTaches(); INTRO.repos = 0;
  INTRO.hero = makeCharAnim();
  INTRO.pie.on = false; INTRO.pie.wait = 80;
  setState('intro');
  return true;
}

// ---------------------------------------------------------------- update (un pas du moteur)
function updateIntro(){
  if(document.hidden) return;   // onglet caché : la séquence se fige (elle ne « finit » pas en arrière-plan)
  if(INTRO.phase === BOOT_CREDITS){
    // les polices d'abord (au plus 0,75 s d'attente) : le texte ne change pas de forme sous les yeux
    if(!INTRO.fontsOk && INTRO.wait < 45){ INTRO.wait++; return; }
    INTRO.t++;
    // pendant le maintien (texte immobile), la suite se prépare par petits morceaux (introPrepare, à chaque image)
    // v0.10.01 : et le son (la sortie audio met du temps à s'ouvrir : avant, l'image se figeait à la première touche)
    if(INTRO.t === 60) initAudio(true);
    if(INTRO.t >= INTRO_CREDITS) introGo(TITLE_SCREEN);
    return;
  }
  if(INTRO.prem){ updatePremiere(); return; }
  if(INTRO.phase !== TITLE_SCREEN) return;
  INTRO.t++;
  const P = INTRO.pie;
  if(P.on){ P.t++; P.x -= REDUCED ? 1.4 : 2.1; P.y = TITLE_MOON.y - 2 + Math.sin(P.t * 0.05) * 5; if(P.x < -70){ P.on = false; P.wait = 540; } }
  else if(save.bestCh[STORY_END] != null && --P.wait <= 0){   // pas avant la fin de la saison 1 : elle dévoilerait la voleuse
    P.on = true; P.t = 0; P.x = W + 50; }
  // XELIAX regarde la pie quand elle passe, sinon sa ficelle
  if(P.on && P.x < W - 10 && P.x > 20){ const dx = P.x - 286, dy = P.y - 250, l = Math.hypot(dx, dy) || 1; TITLE_LOOK.x = dx / l * 0.9; TITLE_LOOK.y = dy / l * 0.9; }
  else { TITLE_LOOK.x = 0.85; TITLE_LOOK.y = 0.3; }
  stepCharAnim(INTRO.hero, {vx:0, vy:0, onGround:true, facing:1, look:TITLE_LOOK});
}

// clic, touche ou bouton : passer les crédits (après 0,6 s), ou entrer depuis l'écran titre
function introPress(x, y){
  if(state !== 'intro') return false;
  if(INTRO.prem) return premPress(x, y);
  if(INTRO.phase === BOOT_CREDITS){
    if(INTRO.t < INTRO_SKIP) return false;
    INTRO.carry = introCreditsAlpha();
    introGo(TITLE_SCREEN);
    return true;
  }
  if(INTRO.phase === TITLE_SCREEN){
    if(INTRO.t < TITLE_READY) return false;
    introOpen();
    return true;
  }
  return false;
}
// le clavier (14) : crédits = Échap, Espace, Entrée ; écran titre = n'importe quelle touche (pas Maj, Ctrl, F5, Tab…)
const INTRO_SKIP_KEYS = new Set([' ', 'enter', 'escape']);
const INTRO_ANY = new Set([' ', 'enter', 'escape', 'backspace', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
function introKey(k){
  if(INTRO.prem) return premKey(k);
  if(INTRO.phase === BOOT_CREDITS) return INTRO_SKIP_KEYS.has(k) && introPress();
  return (k.length === 1 || INTRO_ANY.has(k)) && introPress();
}
// on entre : le son se débloque, petit air d'ouverture, la musique du menu démarre (state 'title', musWant),
// l'écran titre s'ouvre le long de la ficelle sur l'accueil (drawSplash, 13_interface_menus.js)
function introOpen(){
  initAudio();
  SFX.ouverture();
  introSnapshot();
  introGo(MAIN_MENU);
  menu.page = 'home'; menu.from = null; menu.t = 1; menu.introT = 0; menu.heroIn = false;
  menu.splash = {open:true, t:0};
  setState('title');
}
// l'image de l'écran titre au moment d'entrer (sans la ficelle du titre, redessinée par-dessus pendant l'ouverture) :
// l'ouverture glisse deux morceaux de cette image au lieu de redessiner deux fois la scène
function introSnapshot(){
  const cw = canvas.width, ch = canvas.height;
  if(!INTRO.snap){ INTRO.snap = document.createElement('canvas'); }
  if(INTRO.snap.width !== cw || INTRO.snap.height !== ch){ INTRO.snap.width = cw; INTRO.snap.height = ch; }
  const g = toileCtx(INTRO.snap), prev = ctx;
  ctx = g; ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.globalAlpha = 1;
  try{ ctx.save(); drawTitleScreen(true); ctx.restore(); }catch(e){}
  finally{ ctx = prev; }
}
// (l'image figée de l'ouverture est reprise si on la regardait)
toilesGardees(() => { INTRO.scratch = INTRO.grain = INTRO.grainP = INTRO.pieC = null; if(INTRO.snap){ INTRO.snap = null; if(menu.splash) TOILES.apres.push(introSnapshot); } });
function introFree(){ bakedFree('titreButte'); bakedFree('titreButteV'); bakedFree('titreLune'); for(const k of ['nuit1', 'nuit2']) for(const b of [...BANDS.keys()]) if(b.startsWith('op|' + k)) BANDS.delete(b); if(INTRO.snap){ INTRO.snap.width = INTRO.snap.height = 0; INTRO.snap = null; } }
// un dessin fait « à blanc » dans un tout petit canvas : il remplit les caches (bandes de collines, ciels,
// panneaux, couches) sans rien montrer
function introOffscreen(fn){
  if(!INTRO.scratch){ INTRO.scratch = document.createElement('canvas'); INTRO.scratch.width = INTRO.scratch.height = 4;
    toileCtx(INTRO.scratch).drawImage = () => {}; }   // rien n'est montré d'ici : n'y poser aucune image (Firefox les relirait une à une, voir decorPasse, 08f)
  const prev = ctx;
  ctx = toileCtx(INTRO.scratch); ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.globalAlpha = 1;
  try{ ctx.save(); fn(); ctx.restore(); }catch(e){}
  finally{ ctx = prev; }
}

// v0.10.01 : ce que le joueur va voir ensuite, préparé pendant les crédits et l'écran titre, un morceau à la fois : l'écran
// titre, l'accueil, les cartes des chapitres, puis le décor et les blocs de la salle que « Jouer » ouvre. Un seul monde, et pas la
// cabine des couleurs (une trentaine d'images à elle seule) : trop d'images gardées ralentissent Firefox (TOILES_SALLE, 00c).
// Une tâche rend faux tant qu'il lui reste du travail. Le joueur passe l'écran ? Rien n'attend : ce qui manque se fait à
// l'accueil une fois installé, ou en arrivant dans la page, comme avant.
function introTaches(){
  const T = [
    INTRO.prem ? premPrepare : () => introOffscreen(() => drawTitleScreen(true)),
    () => introOffscreen(() => drawHomeScene()),
    () => introOffscreen(() => { const it = menu.introT; menu.introT = 400; try{ drawHome(false); } finally { menu.introT = it; } }),
    () => { if(!deck.built) buildDeck(); },
    () => placeDeck(),
  ];
  for(const i of ALL_MAIN) T.push(() => {
    const k = appIndex(i), c = deck.cards.find(q => q.i === i);
    if(c && k >= 0 && Math.abs(k - appIndex(menuSel)) <= 3 && c.painted < 0) paintCard(c);
  });
  // la page des chapitres mise en place une première fois, invisible, sous les crédits immobiles : c'était la plus longue image du menu
  T.push(() => {
    if(INTRO.phase !== BOOT_CREDITS || INTRO.t > INTRO_IN + INTRO_HOLD - 30){ deckPrep(false); return; }
    deckPrep(true); if(++deck.prep > 8) deckPrep(false); return !deck.prep;
  });
  const salle = [() => decorPrete(1, 4), () => LITE || !DECOR.g || decorScene(), () => introOffscreen(() => drawBackground(camX, camY))];
  if(INTRO.prem) T.splice(1, 0, ...salle);   // la première fois, « Jouer » mène droit au chapitre 1 : sa salle d'abord
  else T.push(...salle);
  T.push(() => introOffscreen(() => pageLumiere()));
  return T;
}
function introPrepare(){
  const F = INTRO.file;
  if(!F.length){ INTRO.file = null; return; }
  const calme = state === 'intro' && INTRO.prem ? premCalme() : state === 'intro' ? INTRO.phase === TITLE_SCREEN || INTRO.t > INTRO_IN : state === 'title' && menu.page === 'home' && !menu.splash && menu.introT > 90;
  if(state !== 'intro' && state !== 'title'){ INTRO.file = null; return; }   // la partie est lancée : plus rien à préparer
  if(!calme || INTRO.repos-- > 0) return;
  INTRO.repos = 1;   // une image sur deux : l'animation garde son rythme
  let fini = true;
  try{ fini = F[0]() !== false; }catch(e){}
  if(fini) F.shift();
}

// ---------------------------------------------------------------- dessin
function drawIntro(){
  if(INTRO.prem){ drawPremiere(); return; }
  if(INTRO.phase === BOOT_CREDITS) drawBootCredits(introCreditsAlpha(), INTRO.t);
  else if(INTRO.phase === TITLE_SCREEN){
    drawTitleScreen(false);
    // crédits passés : leur texte s'efface en 12 pas par-dessus la nuit, au lieu de disparaître d'un coup
    if(INTRO.carry > 0 && INTRO.t < 12){ ctx.save(); ctx.globalAlpha = 1 - INTRO.t / 12; ctx.fillStyle = PAL.nuit; ctx.fillRect(-20, -20, W + 40, H + 40); drawBootText(INTRO.carry, 999); ctx.restore(); }
  }
}
function introCreditsAlpha(){
  const t = INTRO.t;
  if(t < INTRO_IN) return easeOutCubic(t / INTRO_IN);
  if(t < INTRO_IN + INTRO_HOLD) return 1;
  return 1 - easeInCubic(clamp((t - INTRO_IN - INTRO_HOLD) / INTRO_OUT, 0, 1));
}
// le grain : un petit carré de bruit calculé une seule fois, posé en motif, à la résolution de l'écran
function introGrain(){
  if(!INTRO.grain){
    const c = document.createElement('canvas'), n = 128; c.width = c.height = n;
    const g = toileCtx(c), im = g.createImageData(n, n);
    for(let i = 0; i < n * n; i++){ const v = Math.floor(hash(i * 7 + 13) * 255); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
    INTRO.grain = c;
  }
  if(!INTRO.grainP){ try{ INTRO.grainP = ctx.createPattern(INTRO.grain, 'repeat'); }catch(e){ return; } }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha *= 0.045;
  ctx.fillStyle = INTRO.grainP; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}
function drawBootCredits(a, t){
  ctx.fillStyle = PAL.nuit; ctx.fillRect(-20, -20, W + 40, H + 40);
  introGrain();
  drawBootText(a, t);
}
// trois lignes sur l'axe du milieu : la mention, ce que XELIAX a inventé, sa signature
function drawBootText(a, t){
  if(a <= 0.003) return;
  const lift = REDUCED ? () => 0 : i => (1 - easeOutCubic(clamp((t - i * 7) / INTRO_IN, 0, 1))) * 8;
  // les lignes arrivent l'une après l'autre (7 pas d'écart), puis s'effacent ensemble
  const al = i => Math.min(a, easeOutCubic(clamp((t - i * 7) / INTRO_IN, 0, 1)));
  ctx.save();
  // 1. petites capitales espacées, discrètes
  ctx.globalAlpha = al(0);
  ctx.font = `600 9.2px ${FU}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const sp = 'letterSpacing' in ctx;
  if(sp) ctx.letterSpacing = '2.7px';
  ctx.fillStyle = PAL.texte2; ctx.fillText('DÉVELOPPÉ AVEC CLAUDE', W / 2 + (sp ? 1.35 : 0), 114 + lift(0));
  if(sp) ctx.letterSpacing = '0px';
  // 2. la ligne mise en avant
  ctx.globalAlpha = al(1);
  heading('Personnages, idées, boss, mécaniques & histoire', W / 2, 149.5 + lift(1), 15.5, PAL.creme, 'center', false);
  // 3. la signature : ombre dure couleur croûte, sans flou, et la ficelle aux olives dessous
  ctx.globalAlpha = al(2);
  // « par », petit, au-dessus de la signature (demande de l'utilisateur : « par Xeliax »)
  heading('par', W / 2, 179 + lift(2), 14, PAL.texte2, 'center', false);
  const y3 = 229 + lift(2);   // environ 13 unités de vide entre le jambage du « p » et le haut des lettres
  ctx.font = `400 45px ${FD}`; const w3 = ctx.measureText('XELIAX').width;
  ctx.fillStyle = PAL.croute; ctx.fillText('XELIAX', W / 2 + 2.2, y3 + 2.9);
  ctx.fillStyle = PAL.mie; ctx.fillText('XELIAX', W / 2, y3);
  drawFicelle(W / 2 + 2.2, y3 + 19, w3 * 0.86, -0.015, false, 6.5);
  ctx.restore();
}

// l'écran titre. seam = sans la ficelle du titre (l'image figée de l'ouverture la redessine par-dessus)
function drawTitleScreen(seam){
  if(INTRO.prem && INTRO.phase === TITLE_SCREEN){ drawPremiere(seam); return; }   // première fois (13h_premiere_fois.js)
  const t = INTRO.phase === TITLE_SCREEN ? INTRO.t : 200;
  drawTitleDecor(t);
  drawTitleTexte(t, seam);
  // une seule action, en bas ; léger battement (fixe avec « Animations réduites »)
  const ek = q => REDUCED ? 1 : easeOutCubic(clamp(q, 0, 1)), ap = ek((t - 56) / 20), ga = ctx.globalAlpha;
  if(ap > 0){
    const beat = REDUCED ? 1 : 0.62 + 0.38 * (0.5 + 0.5 * Math.cos((t - 76) * 0.055));
    ctx.save(); ctx.globalAlpha = ga * ap * beat;
    txt(PAD.on ? 'Appuie sur un bouton pour entrer' : 'Appuie sur une touche ou clique pour entrer', W / 2, 342, 14, PAL.creme, 600);
    ctx.restore();
  }
  drawTitleNuit(t);
}
// l'arrivée depuis les crédits : la nuit s'ouvre sur la scène
function drawTitleNuit(t){
  const fin = REDUCED ? clamp(1 - t / 20, 0, 1) : 1 - easeOutCubic(clamp(t / 40, 0, 1));
  if(fin > 0.003){ ctx.save(); ctx.globalAlpha *= fin; ctx.fillStyle = PAL.nuit; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.restore(); }
}
// le décor : les Plaines la nuit. lift (0 à 1) : la caméra regarde le ciel, le sol est encore sous l'écran ; vide : la ficelle
// n'est pas encore sur le coussin ; hero : comment dessiner XELIAX (la première fois, 13h_premiere_fois.js)
function drawTitleDecor(t, lift = 0, vide = false, hero = null){
  const cam = REDUCED ? 0 : (t + INTRO.cam0) * 0.35;
  skyFill('titre', TITLE_SKY);
  // étoiles (une sur cinq scintille, pas avec « Animations réduites »)
  const ga = ctx.globalAlpha;
  ctx.fillStyle = PAL.creme;
  for(let i = 0; i < INTRO.stars.length; i++){
    const s = INTRO.stars[i], tw = s.tw && !REDUCED ? 0.45 + 0.55 * Math.abs(Math.sin(frame * 0.02 + i * 1.7)) : 1;
    const x = ((s.x - cam * 0.02) % (W + 40) + W + 40) % (W + 40) - 20;
    ctx.globalAlpha = ga * s.a * tw * clamp(1.2 - s.y / 230, 0, 1);
    ctx.fillRect(Math.round(x), Math.round(s.y + lift * 46), s.r, s.r);
  }
  ctx.globalAlpha = ga;
  // la lune : un aplat crème et trois cratères, sans halo
  const M = TITLE_MOON;
  // v0.10.01 (lumière) : elle a du volume (bord à l'ombre, cratères creusés) et deux nuages minces, éclairés par-dessous elle
  bakedBack('titreLune', 420, 40, 200, 90, 0, 0, lift * 10, () => {
    const g = ctx.createRadialGradient(M.x - 6, M.y - 7, 3, M.x, M.y, M.r); g.addColorStop(0, '#fffaea'); g.addColorStop(0.65, '#f0e4c4'); g.addColorStop(1, '#cdbd98');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(M.x, M.y, M.r, 0, TAU); ctx.fill();
    for(const [dx, dy, r] of [[-8, -6, 5], [7, 4, 4], [-2, 13, 3], [10, -9, 2.2], [-14, 5, 2]]){ ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(M.x + dx + 0.7, M.y + dy + 0.8, r, 0, TAU); ctx.fill(); ctx.fillStyle = '#d3c49e'; ctx.beginPath(); ctx.arc(M.x + dx, M.y + dy, r, 0, TAU); ctx.fill(); }
    const nue = (x, y, w, h, n) => { for(const [d, c] of [[-1, '#b9b4c4'], [0.6, '#3a3d62']]){ ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y + d, w * 0.5, h * 0.4, 0, 0, TAU); for(let k = 0; k < n; k++){ const u = (k + 0.5) / n - 0.5, r = h * (0.5 + 0.7 * hash(k * 7 + n)) * (1 - Math.abs(u)); ctx.moveTo(x + u * w * 0.8 + r * 2, y + d - r * 0.3); ctx.ellipse(x + u * w * 0.8, y + d - r * 0.3, r * 2, r * 0.7, 0, 0, TAU); } ctx.fill(); } };
    nue(M.x + 24, M.y + 14, 74, 5, 7); nue(M.x - 34, M.y + 26, 56, 3.6, 6);
  });
  // la pie passe devant la lune (silhouette)
  const P = INTRO.pie;
  if(P.on) drawPieSilhouette(P.x, P.y, 0.62);
  // les Plaines la nuit, en parallaxe lente (les bandes de collines du jeu, gardées en image) ; les montagnes au loin
  // à peine visibles, pour ne pas lutter avec le titre
  ctx.save(); ctx.globalAlpha = ga * 0.13; if(lift < 1) farMountains(cam * 0.05, 236 + lift * 170, TITLE_TH, 0.05); ctx.restore();
  // v0.10.01 (lumière) : la lune est en haut à droite : les versants qui la regardent bleuissent, la brume dort dans les creux
  if(lift < 1) opColline('nuit1', cam * 0.12, 250 + lift * 190, 22, 0.011, 0.027, '#1c2442', TITLE_LOIN, 0.12);
  if(lift < 1) opColline('nuit2', cam * 0.26, 280 + lift * 225, 14, 0.017, 0.041, '#16222f', TITLE_PRES, 0.26);
  // le premier plan : une butte immobile, bord éclairé par la lune (un filet clair, pas de lueur), l'ombre de XELIAX et
  // le coussin : rien n'y bouge, une seule image gardée (v0.10.01)
  const gx = 286, gy = titleGround(gx);
  if(lift < 0.4) bakedBack(vide ? 'titreButteV' : 'titreButte', 0, 272, W, H - 272 + 20, 20, 0, lift * 260, () => {
    drawTitleKnoll();
    if(!hero){ ctx.fillStyle = 'rgba(3,5,14,0.5)'; ctx.beginPath(); ctx.ellipse(gx - 13, gy + 2.5, 31, 3.6, -0.03, 0, TAU); ctx.fill(); }   // l'ombre s'allonge à gauche, à l'opposé de la lune
    opBed(352, titleGround(352) + 2, 0.92, !vide, false);
  }, hero ? 'h' : '');
  if(hero) hero(); else drawHero(INTRO.hero, gx, gy, 1.9, {});
  // lucioles : nombre fixe, petits points sans lueur
  if(lift < 0.4) ctx.fillStyle = '#e8de8c';
  for(let i = lift < 0.4 ? 0 : 99; i < INTRO.bugs.length; i++){
    const b = INTRO.bugs[i], k = REDUCED ? 0 : t + INTRO.cam0;
    const x = b.x + Math.sin(k * b.sp + b.ph) * 22, y = b.y + Math.cos(k * b.sp * 1.3 + b.ph) * 9 + lift * 240;
    ctx.globalAlpha = ga * (REDUCED ? 0.5 : 0.15 + 0.7 * Math.max(0, Math.sin(k * 0.045 + b.ph * 3)));
    ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
  }
  ctx.globalAlpha = ga;
}
// le titre, la ficelle dessous, une phrase d'ambiance
function drawTitleTexte(t, seam){
  const ga = ctx.globalAlpha;
  const ek = q => REDUCED ? 1 : easeOutCubic(clamp(q, 0, 1));
  const a1 = ek((t - 8) / 26), a2 = ek((t - 16) / 26), af = ek((t - 26) / 24), as = ek((t - 44) / 24);
  ctx.save(); ctx.globalAlpha = ga * a1; heading('L\'aventure', W / 2, 98 + (1 - a1) * 8, 26, PAL.creme); ctx.restore();
  ctx.save(); ctx.globalAlpha = ga * a2; heading('spécifique', W / 2, 154 + (1 - a2) * 8, 60, PAL.creme); ctx.restore();
  if(!seam && af > 0){ ctx.save(); ctx.globalAlpha = ga * af; drawFicelle(W / 2 + 4, TITLE_SEAM, 270 * (0.4 + 0.6 * af), -0.015, false, 10); ctx.restore(); }
  if(as > 0){ ctx.save(); ctx.globalAlpha = ga * as; txt('Tant que la ficelle est là, tout va bien.', W / 2, 210, 14, PAL.texte2, 500); ctx.restore(); }
}
const titleGround = x => 298 + Math.pow((x - 318) / 330, 2) * 34;
function drawTitleKnoll(){
  { const g = ctx.createRadialGradient(TITLE_MOON.x - 20, 292, 20, TITLE_MOON.x - 20, 320, 470); g.addColorStop(0, '#24414a'); g.addColorStop(0.4, '#152529'); g.addColorStop(1, '#0a1014'); ctx.fillStyle = g; }
  ctx.beginPath(); ctx.moveTo(-20, H + 20);
  for(let x = -20; x <= W + 20; x += 16) ctx.lineTo(x, titleGround(x));
  ctx.lineTo(W + 20, H + 20); ctx.closePath(); ctx.fill();
  // brins d'herbe en silhouette sur le bord
  ctx.beginPath();
  for(const b of INTRO.blades){ const y = titleGround(b.x) + 1; ctx.moveTo(b.x - 1.6, y); ctx.lineTo(b.x + b.lean, y - b.h); ctx.lineTo(b.x + 1.6, y); }
  ctx.fill();
  { const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#22343c'); g.addColorStop(0.75, '#7fa5b4'); g.addColorStop(1, '#4a6c78'); ctx.strokeStyle = g; } ctx.lineWidth = 1.5;
  ctx.beginPath(); for(let x = -20; x <= W + 20; x += 16){ const y = titleGround(x) + 0.7; if(x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke();
}
// la pie en silhouette : dessinée dans un petit canvas gardé, puis teintée d'un aplat (source-in)
function drawPieSilhouette(x, y, s){
  const m = ctx.getTransform(), k = clamp(Math.hypot(m.a, m.b), 0.25, 6) * s, w = 72, h = 60;
  let C = INTRO.pieC;
  if(!C){ C = INTRO.pieC = {c:document.createElement('canvas')}; C.g = toileCtx(C.c); }
  const cw = Math.ceil(w * k), ch = Math.ceil(h * k);
  if(C.c.width !== cw || C.c.height !== ch){ C.c.width = cw; C.c.height = ch; }
  else { C.g.setTransform(1, 0, 0, 1, 0, 0); C.g.clearRect(0, 0, cw, ch); }
  const prev = ctx;
  ctx = C.g; ctx.setTransform(k, 0, 0, k, w / 2 * k, h / 2 * k); ctx.globalAlpha = 1;
  try{
    ctx.save(); drawMagpie(PIE_SIL); ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = TITLE_INK; ctx.fillRect(0, 0, cw, ch); ctx.globalCompositeOperation = 'source-over';
  }finally{ ctx = prev; }
  ctx.drawImage(C.c, x - w / 2 * s, y - h / 2 * s, w * s, h * s);
}
